import { chromium } from 'playwright';
import fs from 'fs';

fs.mkdirSync('shots', { recursive: true });
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const probe = {};
let probeAlarm = '';
async function open(theme, language, width, boot) {
  const ctx = await browser.newContext({ viewport: { width, height: 726 }, deviceScaleFactor: 2 });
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
  await nav(2); await page.locator('.qg-tabbar:visible .qg-tab').last().click(); await page.waitForTimeout(900);
  await page.locator('.qgx-all').click(); await page.waitForTimeout(4500);
  await nav(0); await page.waitForTimeout(800); await nav(2); await page.waitForTimeout(1500);
  const playing = await page.locator('.qg-name-playing').count();
  await shot('names-back');
  await scroll(0); const label = await page.locator('.qgx-all').innerText();
  await page.locator('.qgx-all').click(); await page.waitForTimeout(400);
  const afterStop = await page.locator('.qg-name-playing').count();
  await page.locator('.qg-tabbar:visible .qg-tab').nth(3 ).click(); await page.waitForTimeout(400);
  await page.locator('.qg-tabbar:visible .qg-tab', { hasText: /তাসবীহ|Dhikr/ }).first().click(); await page.waitForTimeout(900);
  await into('.qgt-card'); await shot('tasbih');
  await page.locator('.qg-dhikr-ring').click(); await into('.qgt-stage'); await shot('tasbih2');
  await page.locator('.qg-tabbar:visible .qg-tab', { hasText: /অ্যালার্ম|Alarm/ }).first().click(); await page.waitForTimeout(900);
  await scroll(0); await shot('alarm');
  await page.locator('button.qga-more').first().click(); await page.waitForTimeout(500); await into('.qg-al-card'); await shot('alarm-open');
  await page.locator('.qg-al-card .qga-big-time').first().click(); await page.waitForTimeout(500); await shot('picker');
  await page.locator('.qg-tp-wheels .qg-tp-col').nth(1).locator('button').nth(30).click(); await page.waitForTimeout(500);
  await page.locator('.qg-tp-save').click(); await page.waitForTimeout(500); await into('.qg-al-card'); await shot('alarm-after');
  probeAlarm = await page.locator('.qg-al-card .qga-note').first().innerText();
  await page.locator('.qg-tabbar:visible .qg-tab', { hasText: /কিবলা|Qibla/ }).first().click(); await page.waitForTimeout(1200);
  await page.evaluate(() => window.__qgCompassState && window.__qgCompassState(1));
  await page.evaluate(() => window.__qgHeading && window.__qgHeading(40));
  await into('.qg-qibla-card'); await shot('qibla');
  probe[name] = { alarmNote: probeAlarm, errors, playing, label, afterStop, pageWide: await page.evaluate(() => document.getElementById('qg-scroll').scrollWidth > innerWidth) };
  await ctx.close();
}
async function splash(name, language) {
  const { ctx, page, errors } = await open('light', language, 360, true);
  for (const [i, wait] of [[1, 700], [2, 1500], [3, 2600]]) {
    await page.waitForTimeout(wait); await page.screenshot({ path: `shots/${name}-${i}.png` });
  }
  probe[name] = { errors };
  await ctx.close();
}
await run('dark-bn', 'dark', 'bn');
await run('day-en', 'daylight', 'en', 320);
await run('light-bn', 'light', 'bn');
await splash('splash', 'bn');
await browser.close();
fs.writeFileSync('shots/probe.txt', JSON.stringify(probe, null, 1));
