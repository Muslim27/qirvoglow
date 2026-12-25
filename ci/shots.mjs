import { chromium } from 'playwright';
import fs from 'fs';

fs.mkdirSync('shots', { recursive: true });
const browser = await chromium.launch();
const boxes = {};
async function open(theme) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 720 }, deviceScaleFactor: 2 });
  await ctx.addInitScript((theme) => {
    window.__qgSkipBoot = true;
    localStorage.setItem('qg_settings_v1', JSON.stringify({ language: 'bn', theme, onboardingCompleted: true, jamaatMode: 'mine', customJamaat: { fajr: '06:00', dhuhr: '13:30', asr: '16:15', maghrib: '17:30', isha: '19:45' } }));
    window.QirvoBridge = new Proxy({}, { get: () => () => '' });
  }, theme);
  const page = await ctx.newPage();
  await page.goto('http://localhost:4173/');
  await page.waitForTimeout(2500);
  return { ctx, page };
}
const rects = (page, sel) => page.$$eval(sel, (els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }).filter((r) => r[2] > 0));

let { ctx, page } = await open('daylight');
boxes.home = await rects(page, '.qg-next-ornament ~ * button, .qg-next-ornament ~ * [class*="prayer"]');
await page.setViewportSize({ width: 360, height: 900 }); await page.waitForTimeout(500);
await page.screenshot({ path: 'shots/home.png' });
await page.setViewportSize({ width: 360, height: 720 });
await page.locator('header button').last().click();
await page.waitForTimeout(900);
boxes.lang = await rects(page, '.qg-lang-item-selected');
await page.screenshot({ path: 'shots/lang.png' });
await ctx.close();

({ ctx, page } = await open('light'));
await page.locator('.qg-nav-btn').nth(2).click();
await page.waitForTimeout(900);
await page.locator('.qg-tabbar:visible .qg-tab').nth(1).click();
await page.waitForTimeout(900);
await page.locator('.qg-jamaat-card button').first().click();
await page.waitForTimeout(900);
await page.locator('.qg-jamaat-chip.is-mine').first().scrollIntoViewIfNeeded().catch(() => {});
await page.waitForTimeout(500);
boxes.jamaat = await rects(page, '.qg-jamaat-chip.is-mine');
await page.screenshot({ path: 'shots/jamaat.png' });
await ctx.close();
await browser.close();
fs.writeFileSync('shots/probe.txt', JSON.stringify(boxes));
