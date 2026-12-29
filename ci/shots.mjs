import { chromium } from 'playwright';
import fs from 'fs';

fs.mkdirSync('shots', { recursive: true });
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const probe = {};
let probeAlarm = '';
let wheel = [];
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
  await page.locator('.qgh-ramadan').evaluate((e) => e.scrollIntoView({ block: 'center' })); await shot('home-ramadan');
  await page.locator('.qgh-ramadan').click(); await page.waitForTimeout(900); await scroll(0); await shot('ramadan');
  await into('.qgr-times'); await shot('ramadan-times'); await into('.qgr-cal'); await page.locator('.qgr-row button').first().click(); await shot('ramadan-cal');
  await page.locator('.qg-lib-tab').nth(4).click(); await page.waitForTimeout(900); await scroll(0); await shot('zakat');
  await page.locator('.qgz-field input').first().fill('2000000'); await scroll(0); await shot('zakat-due');
  await into('.qgz-card'); await shot('zakat-form'); await scroll(99999); await shot('zakat-end');
  // A dua keeps its Stop button after visiting another page.
  await page.locator('.qg-lib-tab').first().click(); await page.waitForTimeout(700);
  await page.locator('.qg-play-disc').first().click(); await page.waitForTimeout(900);
  await nav(0); await page.waitForTimeout(600); await nav(3);
  const duaBack = await page.locator('.qg-eq-playing').count();
  await page.locator('.qg-play-disc').first().click(); await page.waitForTimeout(400);
  const duaStopped = await page.locator('.qg-eq-playing').count() === 0;
  await nav(0);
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
  await into('.qg-al-card'); await page.locator('.qg-al-card .qga-time-btn').first().click(); await page.waitForTimeout(600); await shot('picker');
  const view = page.locator('.qgw-view').nth(1);
  const value = () => view.getAttribute('aria-valuenow').then(Number);
  const box = await view.boundingBox(); const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  const drag = async (rows) => { await page.mouse.move(cx, cy); await page.mouse.down(); for (let i = 1; i <= 20; i++) { await page.mouse.move(cx, cy - (52 * rows * i) / 20); await page.waitForTimeout(30); } await page.waitForTimeout(150); await page.mouse.up(); await page.waitForTimeout(600); };
  const v0 = await value(); await drag(1); const v1 = await value(); await drag(-2); const v2 = await value();
  await page.locator('.qgw').nth(1).locator('.qgw-arrow').nth(1).click(); await page.waitForTimeout(500); const v3 = await value();
  await page.mouse.click(cx, cy + 104); await page.waitForTimeout(600); const v4 = await value();
  wheel = [v0, v1, v2, v3, v4];
  await page.locator('.qg-tp-save').click(); await page.waitForTimeout(500); await into('.qg-al-card'); await shot('alarm-after');
  await page.locator('.qga-sound').first().evaluate((e) => e.scrollIntoView({ block: 'center' })); await shot('alarm-sound');
  probeAlarm = await page.locator('.qg-al-card .qga-note').first().innerText();
  await page.locator('.qg-tabbar:visible .qg-tab', { hasText: /কিবলা|Qibla/ }).first().click(); await page.waitForTimeout(1200);
  await page.evaluate(() => window.__qgCompassState && window.__qgCompassState(1));
  await page.evaluate(() => window.__qgHeading && window.__qgHeading(40));
  await into('.qg-qibla-card'); await shot('qibla'); await page.waitForTimeout(900); await shot('qibla2'); await page.evaluate(() => window.__qgHeading && window.__qgHeading(277)); await page.waitForTimeout(900); await shot('qibla-facing');
  await nav(4); await page.waitForTimeout(800); await scroll(99999); await page.waitForTimeout(3200); await scroll(99999); await shot('footer');
  probe[name] = { duaBack, duaStopped, wheel, alarmNote: probeAlarm, errors, playing, label, afterStop, pageWide: await page.evaluate(() => document.getElementById('qg-scroll').scrollWidth > innerWidth) };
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
// The two Skip buttons must match, and both must work.
{
  const where = (page, sel) => page.locator(sel).evaluate((e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), c.fontSize, c.borderRadius].join(' '); });
  const res = {};
  let ctx = await browser.newContext({ viewport: { width: 360, height: 726 }, deviceScaleFactor: 2 });
  let page = await ctx.newPage();
  let release; const gate = new Promise((ok) => { release = ok; });
  await page.route(/assets\/.*\.js$/, async (r) => { await gate; await r.continue(); });
  await page.goto('http://localhost:4173/', { waitUntil: 'commit' });
  await page.locator('.qg-boot-skip').waitFor();
  res.first = await where(page, '.qg-boot-skip');
  await page.locator('.qg-boot-skip').click({ noWaitAfter: true }); release(); await page.waitForTimeout(4500);
  res.afterFirstTap = await page.locator('.qgx-skip').count();
  await ctx.close();
  // Picture of the first frame: the app script never arrives.
  ctx = await browser.newContext({ viewport: { width: 360, height: 726 }, deviceScaleFactor: 2 });
  page = await ctx.newPage();
  await page.route(/assets\/.*\.js$/, (r) => r.abort());
  await page.goto('http://localhost:4173/'); await page.waitForTimeout(2000); await page.screenshot({ path: 'shots/skip-first.png' });
  await ctx.close();
  ({ ctx, page } = await open('light', 'en', 360, true));
  await page.locator('.qgx-skip').waitFor(); await page.waitForTimeout(3200);
  res.second = await where(page, '.qgx-skip'); await page.screenshot({ path: 'shots/skip-second.png' });
  await page.locator('.qgx-skip').click(); await page.waitForTimeout(1200);
  res.afterSecondTap = await page.locator('.qgx-skip').count();
  await ctx.close();
  probe.skip = res;
}
await browser.close();
fs.writeFileSync('shots/probe.txt', JSON.stringify(probe, null, 1));
