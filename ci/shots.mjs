import { chromium } from 'playwright';
import fs from 'fs';

fs.mkdirSync('shots', { recursive: true });
const browser = await chromium.launch();
const probe = {};
async function run(name, theme, language) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 1100 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(([theme, language]) => {
    window.__qgSkipBoot = true;
    localStorage.setItem('qg_settings_v1', JSON.stringify({ language, theme, onboardingCompleted: true, jamaatMode: 'mine', customJamaat: { fajr: '06:00', dhuhr: '13:30' } }));
    window.QirvoBridge = new Proxy({}, { get: () => () => '' });
  }, [theme, language]);
  const page = await ctx.newPage();
  await page.goto('http://localhost:4173/');
  await page.waitForTimeout(2500);
  await page.locator('.qg-nav-btn').nth(2).click();
  await page.waitForTimeout(900);
  await page.locator('.qg-tabbar:visible .qg-tab').nth(1).click();
  await page.waitForTimeout(900);
  const top = () => page.locator('.qgj').evaluate((e) => e.scrollIntoView({ block: 'start' }));
  await top(); await page.waitForTimeout(500);
  await page.screenshot({ path: `shots/${name}-closed.png` });
  await page.locator('.qgj-head').click();
  await page.waitForTimeout(600);
  await top(); await page.waitForTimeout(500);
  await page.screenshot({ path: `shots/${name}-open.png` });
  await page.locator('.qgj-head').click();
  await page.locator('.qgo-tile').nth(2).click();
  await page.waitForTimeout(600);
  await top(); await page.waitForTimeout(500);
  await page.screenshot({ path: `shots/${name}-offset.png` });
  probe[name] = await page.evaluate(() => [...document.querySelectorAll('.qgj-cell-time,.qgo-val,.qgo-name,.qgj-cell-name,.qgj-name')].filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0).map((e) => e.textContent));
  await ctx.close();
}
await run('light', 'light', 'bn');
await run('day', 'daylight', 'bn');
await run('dark', 'dark', 'ru');
await browser.close();
fs.writeFileSync('shots/probe.txt', JSON.stringify(probe));
