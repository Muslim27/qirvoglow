import { chromium } from 'playwright';
import fs from 'fs';

fs.mkdirSync('shots', { recursive: true });
const browser = await chromium.launch();
const out = [];
for (const theme of ['dark', 'daylight']) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 760 }, deviceScaleFactor: 2 });
  await ctx.addInitScript((theme) => {
    window.__qgSkipBoot = true;
    localStorage.setItem('qg_settings_v1', JSON.stringify({ language: 'en', theme, onboardingCompleted: true }));
    window.QirvoBridge = new Proxy({}, { get: (_t, k) => () => (k === 'getLockPermissions' ? 'usage=0,overlay=1,access=0' : '') });
  }, theme);
  const page = await ctx.newPage();
  await page.goto('http://localhost:4173/');
  await page.waitForTimeout(2500);
  await page.locator('.qg-nav-btn').nth(2).click();
  await page.waitForTimeout(1000);
  await page.locator('.qg-tabbar:visible .qg-tab').nth(1).click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `shots/${theme}-lock.png` });
  // which CSS draws a line on the top edge only?
  out.push(`== ${theme}`, ...await page.evaluate(() => {
    const res = [];
    const match = (el) => {
      const rules = [];
      const walk = (list) => { for (const r of list) { if (r.cssRules && !r.selectorText) walk(r.cssRules); else if (r.selectorText && /border|box-shadow|outline/.test(r.style.cssText)) { try { if (el.matches(r.selectorText)) rules.push(`${r.selectorText.slice(0, 160)} { ${r.style.cssText.slice(0, 260)} }`); } catch {} } } };
      for (const s of document.styleSheets) { try { walk(s.cssRules); } catch {} }
      return rules;
    };
    for (const sel of ['.qg-lock-page h2', '.qg-lock-page h2 + p', '.qg-lock-tab span', '.qg-enable-lock-row span.block']) {
      const el = document.querySelector(sel);
      if (!el) { res.push(sel + ' missing'); continue; }
      const c = getComputedStyle(el);
      res.push(`${sel}: top=${c.borderTopWidth} ${c.borderTopStyle} ${c.borderTopColor} bottom=${c.borderBottomWidth} shadow=${c.boxShadow}`);
      res.push(...match(el));
    }
    return res;
  }));
  await page.locator('#qg-scroll').evaluate((e) => e.scrollTo(0, 260)).catch(() => {});
  await page.waitForTimeout(400);
  await page.locator('button.qg-lang-btn, header button').last().click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: `shots/${theme}-lang.png` });
  await ctx.close();
}
await browser.close();
fs.writeFileSync('shots/probe.txt', out.join('\n'));
