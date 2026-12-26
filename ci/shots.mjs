import { chromium } from 'playwright';
import fs from 'fs';

fs.mkdirSync('shots', { recursive: true });
const browser = await chromium.launch();
const probe = {};
async function run(name, theme, language, width = 360) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(([theme, language]) => {
    window.__qgSkipBoot = true;
    localStorage.setItem('qg_settings_v1', JSON.stringify({ language, theme, onboardingCompleted: true }));
    window.QirvoBridge = new Proxy({}, { get: () => () => '' });
  }, [theme, language]);
  const page = await ctx.newPage();
  await page.goto('http://localhost:4173/');
  await page.waitForTimeout(2500);
  const shot = async (s) => { await page.waitForTimeout(600); await page.screenshot({ path: `shots/${name}-${s}.png` }); };
  const scroll = (y) => page.evaluate((y) => document.getElementById('qg-scroll').scrollTo(0, y), y);
  await shot('home');
  await scroll(620); await shot('home2');
  probe[name] = await page.evaluate(() => ({
    lines: [...document.querySelectorAll('#qg-scroll *')].filter((e) => getComputedStyle(e).backgroundImage.includes('255, 244, 205')).length,
    shadows: [...document.querySelectorAll('#qg-scroll *')].filter((e) => getComputedStyle(e).boxShadow !== 'none').length,
    dateClip: [...document.querySelectorAll('.qg-dates-value,.qg-dates-label')].filter((e) => e.scrollWidth > e.clientWidth + 1).length,
    pageWide: document.getElementById('qg-scroll').scrollWidth > innerWidth,
  }));
  for (const [i, s] of [[1, 'quran'], [2, 'worship'], [4, 'settings']]) {
    await page.locator('.qg-nav-btn').nth(i).click(); await scroll(0); await shot(s);
  }
  await scroll(600); await shot('settings2');
  await page.locator('.qg-nav-btn').nth(2).click();
  await page.locator('.qg-tabbar:visible .qg-tab').nth(1).click(); await scroll(0); await shot('lock');
  await ctx.close();
}
await run('dark', 'dark', 'bn');
await run('amoled', 'amoled', 'bn');
await run('light', 'light', 'bn');
await run('day', 'daylight', 'bn');
await run('ar', 'dark', 'ar');
await run('ru', 'amoled', 'ru', 320);
await browser.close();
fs.writeFileSync('shots/probe.txt', JSON.stringify(probe, null, 1));
