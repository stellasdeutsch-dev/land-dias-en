// Личный срок 5-15 минут: node qa/deadline.mjs [base]
// 1) у новых посетителей длительность случайная в пределах 300-900 с; 2) отсчёт мм:сс идёт;
// 3) после нуля плашки скрываются, страница работает; 4) после перезагрузки срок не начинается заново.
import { chromium } from '/Users/shyngysnarseyit/Downloads/alterna/pdf-guides/node_modules/playwright/index.mjs';
const base = process.argv[2] || 'http://127.0.0.1:8705/';
const b = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
const durations = [];
for (let i = 0; i < 8; i++) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  await p.goto(base, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => localStorage.getItem('diasDeadlineMin'));
  durations.push(await p.evaluate(() => Math.round((+localStorage.getItem('diasDeadlineMin') - Date.now()) / 1000)));
  await ctx.close();
}
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
const p = await ctx.newPage();
const errors = []; p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await p.goto(base, { waitUntil: 'networkidle' });
const read = () => p.evaluate(() => [...document.querySelectorAll('[data-deadline]')].map(e => e.hidden ? 'hidden' : e.textContent.trim()));
const t1 = await read(); await p.waitForTimeout(2100); const t2 = await read();
// срок на исходе: конец через 3 с
await p.evaluate(() => localStorage.setItem('diasDeadlineMin', String(Date.now() + 3000)));
await p.reload({ waitUntil: 'networkidle' });
const before = await read();
await p.waitForTimeout(4200);
const after = await read();
const events = await p.evaluate(() => (window.dataLayer || []).map(e => e.event));
await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(500);
const afterReload = await read();
const buy = await p.evaluate(() => document.querySelectorAll('a[data-buy]').length);
const ok = durations.every(d => d >= 299 && d <= 900) && /осталось \d\d:\d\d$/.test(t1[0]) && t1[0] !== t2[0]
  && before.every(t => t !== 'hidden') && after.every(t => t === 'hidden') && afterReload.every(t => t === 'hidden') && buy > 0 && !errors.length;
console.log(JSON.stringify({ ok, durationsSec: durations, start: t1, after2s: t2, before3sEnd: before, afterEnd: after, endEvent: events.includes('deadline_end'), afterReload, buyLinks: buy, errors }, null, 1));
await b.close();
process.exit(ok ? 0 : 1);
