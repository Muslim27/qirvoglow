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
  await scroll(0); await shot('home');
  await into('.qgh-clock'); await shot('home2');
  await into('.qgh-count'); await shot('home3');
  await nav(1); await page.locator('#qg-surah-1').click(); await page.waitForTimeout(3500);
  await into('.qgx-fontsize'); await shot('font');
  await page.locator('.qg-word').nth(5).click(); await shot('popup');
  await page.locator('.qg-word-popup-overlay').click({ position: { x: 5, y: 5 } });
  const hifz = page.locator('button.qg-rpill[aria-pressed]').nth(2);
  await hifz.evaluate((e) => e.click()); await page.waitForTimeout(500);
  await into('.qg-memo-bar'); await shot('hifz');
  await page.locator('.qg-word-hidden').nth(5).click(); await shot('hifz-reveal');
  await nav(2); await page.locator('.qg-tabbar:visible .qg-tab').last().click(); await page.waitForTimeout(900);
  await page.locator('.qgx-quiz').click(); await page.waitForTimeout(400); await into('.qgx-back'); await shot('quiz');
  await page.locator('.qgx-back').click(); await page.waitForTimeout(500);
  const backOk = (await page.locator('.qgx-back').count()) === 0;
  probe[name] = { errors, backOk, pageWide: await page.evaluate(() => document.getElementById('qg-scroll').scrollWidth > innerWidth) };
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
await run('dark-bn', 'dark', 'bn');
await run('amoled-en', 'amoled', 'en', 320);
await run('light-bn', 'light', 'bn');
await splash('splash', 'bn');
await browser.close();
fs.writeFileSync('shots/probe.txt', JSON.stringify(probe, null, 1));
