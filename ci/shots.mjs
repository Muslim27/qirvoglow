import { chromium } from 'playwright';
import fs from 'fs';

fs.mkdirSync('shots', { recursive: true });
const browser = await chromium.launch();
const log = [];
const runs = [
  { name: 'ru-day', lang: 'ru', theme: 'daylight', geo: null },
  { name: 'ar-dark', lang: 'ar', theme: 'dark', geo: { latitude: 40.71, longitude: -74.0 } },
  { name: 'bn-light', lang: 'bn', theme: 'light', geo: { latitude: 23.81, longitude: 90.41 } },
  { name: 'tr-day', lang: 'tr', theme: 'daylight', geo: { latitude: -6.2, longitude: 106.8 } },
];
for (const run of runs) {
  const ctx = await browser.newContext({ viewport: { width: 384, height: 832 }, deviceScaleFactor: 1, timezoneId: 'Asia/Dhaka', permissions: run.geo ? ['geolocation'] : [], ...(run.geo ? { geolocation: run.geo } : {}) });
  await ctx.addInitScript(({ lang, theme }) => {
    window.__qgSkipBoot = true;
    if (!localStorage.getItem('__init')) {
      localStorage.setItem('__init', '1');
      window.__seed = { lang, theme };
    }
    const answers = { getLockPermissions: 'usage=0,overlay=1,access=0', getAlarmPermissions: 'notif=0,exact=1,full=1' };
    window.QirvoBridge = new Proxy({}, { get: (_t, key) => () => answers[key] ?? '' });
  }, run);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => log.push(`${run.name}: ${e.message}`));
  await page.goto('http://localhost:4173/');
  await page.evaluate(({ lang, theme }) => {
    const key = Object.keys(localStorage).find((k) => /settings/i.test(k));
    const k = key || 'qg_settings_v1';
    const s = JSON.parse(localStorage.getItem(k) || '{}');
    localStorage.setItem(k, JSON.stringify({ ...s, language: lang, theme, onboardingCompleted: true, prayerSummary: true }));
  }, run);
  await page.reload();
  await page.waitForTimeout(2500);
  const shot = async (n, full = true) => { await page.screenshot({ path: `shots/${run.name}-${n}.png`, fullPage: full }); };
  // The app scrolls inside #qg-scroll: grow the viewport so a full page fits one picture.
  const tall = async (h) => { await page.setViewportSize({ width: 384, height: h }); await page.waitForTimeout(500); };
  const nav = async (i) => { await page.locator('.qg-nav-btn').nth(i).click(); await page.waitForTimeout(1200); };
  const tab = async (i) => { await page.locator('.qg-tabbar:visible .qg-tab').nth(i).click(); await page.waitForTimeout(1000); };
  const step = async (label, fn) => { try { await fn(); } catch (e) { log.push(`${run.name} ${label}: ${e.message.split('\n')[0]}`); } };
  await step('home', () => shot('01-home', false));
  await step('prayer', async () => { await nav(2); await tab(0); await tall(1500); await shot('02-prayer'); });
  await step('lock', async () => { await tab(1); await shot('03-lock-auto'); for (const [i, n] of [[1, 'manual'], [2, 'perms'], [3, 'summary']]) { await page.locator('.qg-lock-tab').nth(i).click(); await page.waitForTimeout(700); await shot(`03-lock-${n}`); } });
  await step('alarm', async () => { await tab(2); await page.locator('.qg-al-main').first().click(); await page.locator('button:has-text("＋")').click(); await page.waitForTimeout(600); await shot('04-alarm'); await page.locator('.qg-tp-btn:visible').first().click(); await page.waitForTimeout(800); await shot('04-picker', false); await page.locator('.qg-tp-cancel').click(); });
  await step('qibla', async () => { await tall(1000); await tab(3); await page.waitForTimeout(2500); await shot('05-compass'); await page.locator('.qg-qibla-toggle button').nth(1).click(); await page.waitForTimeout(1500); await shot('05-map'); });
  await step('quran', async () => { await nav(1); await shot('06-quran', false); });
  await ctx.close();
}
await browser.close();
fs.writeFileSync('shots/errors.txt', log.join('\n'));
