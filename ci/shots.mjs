import { chromium } from 'playwright';
import fs from 'fs';

fs.mkdirSync('shots', { recursive: true });
const browser = await chromium.launch();
const probe = {};
async function run(name, theme, language, extra = {}, width = 360) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(([theme, language, extra]) => {
    window.__qgSkipBoot = true;
    localStorage.setItem('qg_settings_v1', JSON.stringify({ language, theme, onboardingCompleted: true, ...extra }));
    window.QirvoBridge = new Proxy({}, { get: () => () => '' });
  }, [theme, language, extra]);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('http://localhost:4173/');
  await page.waitForTimeout(2500);
  const shot = async (s) => { await page.waitForTimeout(600); await page.screenshot({ path: `shots/${name}-${s}.png` }); };
  const scroll = (y) => page.evaluate((y) => document.getElementById('qg-scroll').scrollTo(0, y), y);
  await page.locator('.qg-nav-btn').nth(3).click(); await page.waitForTimeout(800);
  await page.locator('.qg-lib-tab').nth(1).click(); await scroll(0); await shot('duas');
  await scroll(700); await shot('duas2'); await scroll(0);
  await page.locator('[data-dua-topic="nabi"]').click(); await shot('nabi');
  await page.locator('.qg-allduas article button[aria-expanded]').first().click(); await shot('nabi-open');
  await page.goBack(); await page.waitForTimeout(700);
  const backOk = await page.locator('[data-dua-topic="quran"]').count();
  await page.locator('[data-dua-topic="quran"]').click(); await page.waitForTimeout(500);
  await page.locator('.qg-allduas article button[aria-expanded]').nth(9).click(); await shot('quran-open');
  await page.locator('.qg-nav-btn').nth(2).click(); await page.waitForTimeout(700);
  await page.locator('.qg-tabbar:visible .qg-tab').nth(1).click(); await page.waitForTimeout(700);
  await page.locator('.qgo').evaluate((e) => e.scrollIntoView({ block: 'start' })); await shot('lock');
  probe[name] = { tiles: await page.locator('.qgo-val').allInnerTexts(), errors, backOk, title: await page.locator('.qgo-title').innerText(), example: await page.locator('.qgo-example').innerText(),
    pageWide: await page.evaluate(() => document.getElementById('qg-scroll').scrollWidth > innerWidth) };
  await ctx.close();
}
await run('light-bn', 'light', 'bn');
await run('dark-bn', 'dark', 'bn');
await run('light-en', 'daylight', 'en');
await run('us-en', 'amoled', 'en', { countryCode: 'US', customLat: 40.7, customLng: -74, customCityName: 'New York' });
await run('ru', 'dark', 'ru', { countryCode: 'RU' }, 320);
await browser.close();
fs.writeFileSync('shots/probe.txt', JSON.stringify(probe, null, 1));
