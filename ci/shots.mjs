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
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('http://localhost:4173/');
  await page.waitForTimeout(2500);
  const shot = async (s) => { await page.waitForTimeout(600); await page.screenshot({ path: `shots/${name}-${s}.png` }); };
  const scroll = (y) => page.evaluate((y) => document.getElementById('qg-scroll').scrollTo(0, y), y);
  await page.locator('.qg-nav-btn').nth(3).click(); await page.waitForTimeout(800);
  await page.locator('.qg-lib-tab').nth(1).click(); await scroll(0);
  await page.locator('[data-dua-topic="nabi"]').click(); await shot('list');
  await page.locator('[data-dua="x_quls"]').click(); await shot('quls');
  await scroll(700); await shot('quls2'); await scroll(99999); await shot('quls-end');
  await page.locator('.qg-dua-next').click(); await shot('next');
  const afterNext = await page.locator('.qg-dua-page h2').innerText();
  await page.locator('.qg-dua-prev').click(); await page.locator('.qg-dua-prev').click(); await page.waitForTimeout(300);
  const afterPrev = await page.locator('.qg-dua-page h2').innerText();
  await page.goBack(); await page.waitForTimeout(600);
  const backToList = await page.locator('[data-dua="x_quls"]').count();
  await page.goBack(); await page.waitForTimeout(600);
  const backToTopics = await page.locator('[data-dua-topic="quran"]').count();
  await page.locator('[data-dua-topic="quran"]').click(); await page.locator('[data-dua="q10"]').click(); await shot('q10');
  // leaving the tab must not leave stuck history entries
  await page.locator('.qg-nav-btn').nth(0).click(); await page.waitForTimeout(700);
  const depth = await page.evaluate(() => history.state?.qgDepth || 0);
  await page.locator('.qg-nav-btn').nth(4).click(); await page.waitForTimeout(700); await shot('settings');
  await scroll(99999); await shot('settings-end');
  probe[name] = { errors, afterNext, afterPrev, backToList, backToTopics, depth,
    pageWide: await page.evaluate(() => document.getElementById('qg-scroll').scrollWidth > innerWidth) };
  await ctx.close();
}
await run('dark-bn', 'dark', 'bn');
await run('amoled-bn', 'amoled', 'bn', 320);
await run('light-en', 'light', 'en');
await browser.close();
fs.writeFileSync('shots/probe.txt', JSON.stringify(probe, null, 1));
