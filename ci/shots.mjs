import { chromium } from 'playwright';
import fs from 'fs';

fs.mkdirSync('shots', { recursive: true });
const browser = await chromium.launch();
const probe = {};
async function run(name, theme, language, width = 360, zoom = 1) {
  const ctx = await browser.newContext({ viewport: { width, height: 1100 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(([theme, language]) => {
    window.__qgSkipBoot = true;
    localStorage.setItem('qg_settings_v1', JSON.stringify({ language, theme, onboardingCompleted: true, jamaatMode: 'mine', customJamaat: { fajr: '06:00', dhuhr: '13:30' } }));
    window.QirvoBridge = new Proxy({}, { get: () => () => '' });
  }, [theme, language]);
  const page = await ctx.newPage();
  await page.goto('http://localhost:4173/');
  await page.waitForTimeout(2500);
  if (zoom !== 1) await page.addStyleTag({ content: `.qg-lock-page .qgj *,.qg-lock-page .qgo *{zoom:${zoom}}` });
  await page.locator('.qg-nav-btn').nth(2).click();
  await page.waitForTimeout(900);
  await page.locator('.qg-tabbar:visible .qg-tab').nth(1).click();
  await page.waitForTimeout(900);
  await page.setViewportSize({ width, height: 1500 });
  for (const [i, t] of ['auto', 'manual', 'perms', 'summary'].entries()) {
    await page.locator('.qg-lock-tab').nth(i).click(); await page.waitForTimeout(400);
    await page.locator('.qg-lock-page').evaluate((e) => e.scrollIntoView({ block: 'start' })); await page.waitForTimeout(400);
    await page.screenshot({ path: `shots/${name}-tab-${t}.png` });
  }
  await page.locator('.qg-lock-tab').nth(0).click();
  await page.setViewportSize({ width, height: 1100 });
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
  probe[name + 'Overlap'] = await page.evaluate(async () => { document.querySelector('.qgj-head').click(); await new Promise((r) => setTimeout(r, 500)); return [...document.querySelectorAll('.qgj-row')].filter((row) => { const a = row.querySelector('.qgj-names').getBoundingClientRect(), b = row.querySelector('.qgj-act').getBoundingClientRect(), r = row.getBoundingClientRect(); return (a.right > b.left + 1 && a.bottom > b.top + 1 && b.bottom > a.top + 1) || b.right > r.right + 1; }).length; });
  probe[name] = await page.evaluate(() => [...document.querySelectorAll('.qgj-cell-time,.qgo-val,.qgo-name,.qgj-cell-name,.qgj-name')].filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0).map((e) => e.textContent));
  await ctx.close();
}
await run('light', 'light', 'bn');
await run('day', 'daylight', 'bn');
await run('dark', 'dark', 'ru');
await run('narrow', 'daylight', 'bn', 320);
for (const [name, theme, language] of [['al-day', 'daylight', 'en'], ['al-light', 'light', 'bn'], ['al-dark', 'dark', 'ru']]) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(([theme, language]) => {
    window.__qgSkipBoot = true;
    localStorage.setItem('qg_settings_v1', JSON.stringify({ language, theme, onboardingCompleted: true }));
    window.QirvoBridge = new Proxy({}, { get: () => () => '' });
  }, [theme, language]);
  const page = await ctx.newPage();
  await page.goto('http://localhost:4173/'); await page.waitForTimeout(2500);
  await page.locator('.qg-nav-btn').nth(2).click(); await page.waitForTimeout(900);
  await page.locator('.qg-tabbar:visible .qg-tab').nth(2).click(); await page.waitForTimeout(900);
  const sw = page.locator('.qg-al-card input.qg-premium-switch');
  if (!(await sw.first().isChecked())) await sw.first().click();
  await page.waitForTimeout(400);
  await page.locator('.qg-al-card').first().evaluate((e) => window.scrollBy(0, e.getBoundingClientRect().top - 150));
  await page.locator('.qg-al-card').first().evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(500);
  await page.screenshot({ path: `shots/${name}.png` });
  await ctx.close();
}
for (const theme of ['daylight', 'dark']) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 720 }, deviceScaleFactor: 2 });
  await ctx.addInitScript((theme) => {
    window.__qgSkipBoot = true;
    localStorage.setItem('qg_settings_v1', JSON.stringify({ language: 'bn', theme, onboardingCompleted: true }));
    window.QirvoBridge = new Proxy({}, { get: () => () => '' });
  }, theme);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await page.goto('http://localhost:4173/'); await page.waitForTimeout(2500);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const timed = (sel, idx, ready) => page.evaluate(async ([sel, idx, ready]) => {
    const t = performance.now();
    const el = document.querySelectorAll(sel)[idx]; if (sel === '.qg-nav-btn') el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); else el.click();
    while (!document.querySelector(ready)) { await new Promise((r) => requestAnimationFrame(r)); if (performance.now() - t > 15000) break; }
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
    return Math.round(performance.now() - t);
  }, [sel, idx, ready]);
  const heavy = () => page.evaluate(() => [...document.querySelectorAll('main.qg-scroll *')].filter((e) => ['', '::before', '::after'].some((p) => { const s = getComputedStyle(e, p || null); return s.boxShadow !== 'none' || (s.backdropFilter && s.backdropFilter !== 'none'); })).length);
  const res = {};
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.locator('.qg-nav-btn').nth(1).click();
  await page.locator('[id^="qg-surah-"]').first().waitFor({ timeout: 60000 }).catch(async () => { await page.screenshot({ path: `shots/perf-fail-${theme}.png` }); });
  res.errors = errors;
  res.surahMs = await timed('[id^="qg-surah-"]', 0, '[id^="ayah-"]');
  await page.screenshot({ path: `shots/perf-reader-${theme}.png` });
  await page.goto('http://localhost:4173/'); await page.waitForTimeout(4000);
  for (const [i, n] of [[0, 'home'], [1, 'quran'], [2, 'worship'], [3, 'library'], [4, 'settings']]) {
    res[n + 'Ms'] = await timed('.qg-nav-btn', i, '.qg-tab-pane[data-qg-active="1"]');
    await page.waitForTimeout(1200);
    res[n + 'Heavy'] = await heavy();
  }
  await page.screenshot({ path: `shots/perf-settings-${theme}.png` });
  await page.locator('main.qg-scroll').evaluate((e) => e.scrollTo(0, e.scrollHeight));
  await page.waitForTimeout(100);
  await page.screenshot({ path: `shots/perf-settings-bottom-${theme}.png` });
  probe['perf-' + theme] = res;
  await ctx.close();
}
for (const [theme, language] of [['daylight', 'bn'], ['dark', 'en']]) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 720 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(([theme, language]) => {
    window.__qgSkipBoot = true;
    localStorage.setItem('qg_settings_v1', JSON.stringify({ language, theme, onboardingCompleted: true }));
    window.QirvoBridge = new Proxy({}, { get: () => () => '' });
  }, [theme, language]);
  const page = await ctx.newPage();
  await page.goto('http://localhost:4173/'); await page.waitForTimeout(2500);
  await page.locator('.qg-nav-btn').nth(4).click(); await page.waitForTimeout(1200);
  await page.locator('.qg-select-trigger').last().evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(500);
  await page.screenshot({ path: `shots/sel-${theme}.png` });
  await page.locator('.qg-nav-btn').nth(2).click(); await page.waitForTimeout(900);
  await page.locator('.qg-tabbar:visible .qg-tab').last().click(); await page.waitForTimeout(900);
  await page.getByRole('button', { name: /Quiz|কুইজ/ }).first().click(); await page.waitForTimeout(900);
  await page.locator('.qg-quiz-restart').evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(400);
  await page.screenshot({ path: `shots/quiz-${theme}.png` });
  const opts = page.locator('.qg-quiz-next button');
  let seen = {};
  for (let i = 0; i < 8 && !(seen.win && seen.wrong); i++) {
    await opts.nth(seen.wrong ? i % 4 : 0).click(); await page.waitForTimeout(650);
    const win = await page.locator('.qg-quiz-next button.qg-quiz-shake').count() === 0;
    const k = win ? 'win' : 'wrong';
    if (!seen[k]) { seen[k] = 1; await page.screenshot({ path: `shots/${k}-${theme}.png` }); }
    await page.waitForTimeout(2600);
  }
  await ctx.close();
}
await browser.close();
fs.writeFileSync('shots/probe.txt', JSON.stringify(probe));
