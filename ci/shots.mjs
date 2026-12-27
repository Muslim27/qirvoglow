import { chromium } from 'playwright';
import fs from 'fs';

fs.mkdirSync('shots', { recursive: true });
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const probe = {};
async function open(theme, language, width, boot) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(([theme, language, boot]) => {
    window.__qgSkipBoot = !boot;
    localStorage.setItem('qg_settings_v1', JSON.stringify({ language, theme, onboardingCompleted: true }));
    if (!boot) window.QirvoBridge = new Proxy({}, { get: () => () => '' });
  }, [theme, language, boot]);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('http://localhost:4173/');
  return { ctx, page, errors };
}
async function run(name, theme, language, width = 360) {
  const { ctx, page, errors } = await open(theme, language, width, false);
  await page.waitForTimeout(2500);
  const shot = async (s) => { await page.waitForTimeout(700); await page.screenshot({ path: `shots/${name}-${s}.png` }); };
  const scroll = (y) => page.evaluate((y) => document.getElementById('qg-scroll').scrollTo(0, y), y);
  const into = (sel) => page.locator(sel).first().evaluate((e) => e.scrollIntoView({ block: 'start' }));
  const nav = async (i) => { await page.locator('.qg-nav-btn').nth(i).click(); await page.waitForTimeout(900); await scroll(0); };
  await into('.qgx-day'); await shot('home-cards');
  await into('.qgx-tile'); await shot('home-tiles');
  await nav(1); await shot('quran');
  await nav(2); await page.locator('.qg-tabbar:visible .qg-tab').last().click(); await page.waitForTimeout(900);
  await scroll(0); await shot('names');
  await into('.qgx-voices'); await shot('voices');
  await page.locator('.qgx-quiz').click(); await page.waitForTimeout(400); await into('.qgx-timer'); await shot('quiz');
  await page.waitForTimeout(5200); await shot('quiz-timeout');
  await page.waitForTimeout(3000);
  const timerAfter = await page.locator('.qgx-timer-num').innerText().catch(() => 'none');
  await nav(3); await page.locator('.qg-lib-tab').nth(1).click(); await scroll(0);
  await page.locator('[data-dua-topic="nabi"]').click(); await shot('dua-list');
  await page.locator('[data-dua="x_quls"]').click(); await shot('dua-page');
  probe[name] = { errors, timerAfter,
    pageWide: await page.evaluate(() => document.getElementById('qg-scroll').scrollWidth > innerWidth) };
  await ctx.close();
}
async function splash(name, language) {
  const { ctx, page, errors } = await open('light', language, 360, true);
  for (const [i, wait] of [[1, 700], [2, 1500], [3, 2000]]) {
    await page.waitForTimeout(wait); await page.screenshot({ path: `shots/${name}-${i}.png` });
  }
  probe[name] = { errors };
  await ctx.close();
}
await run('light-bn', 'light', 'bn');
await run('dark-bn', 'dark', 'bn', 320);
await run('day-en', 'daylight', 'en');
await splash('splash', 'bn');
await browser.close();
fs.writeFileSync('shots/probe.txt', JSON.stringify(probe, null, 1));
