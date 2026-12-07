// Проверка лендинга Dias English: node qa/shoot.mjs [base] [ширины] [reduce]
// scrollWidth = ширина, все img загрузились, нет ошибок консоли, все кнопки покупки ведут на ссылку Dias.
// Скриншоты: qa/full-<w>.png (вся страница) и qa/first-<w>.png (первый экран).
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from '/Users/shyngysnarseyit/Downloads/alterna/pdf-guides/node_modules/playwright/index.mjs';
const base = process.argv[2] || 'http://127.0.0.1:8705/';
const widths = (process.argv[3] || '390,834,1440').split(',').map(Number);
const rm = process.argv[4] === 'reduce';
const BUY = 'https://app.lava.top/products/2c950aa0-d8be-4317-8f39-0f9b4016f5da';
const out = fileURLToPath(new URL('./', import.meta.url));
const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
const report = [];
let fail = 0;
for (const w of widths) {
  const page = await browser.newPage({ viewport: { width: w, height: w > 800 ? 900 : 844 }, deviceScaleFactor: 1, reducedMotion: rm ? 'reduce' : 'no-preference' });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  page.on('requestfailed', r => errors.push('failed ' + r.url()));
  await page.goto(base + '?utm_source=qa&utm_campaign=test', { waitUntil: 'networkidle' });
  const H = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += 500) { await page.evaluate(v => scrollTo(0, v), y); await page.waitForTimeout(rm ? 30 : 110); }
  // lazy-картинки внизу могут ещё грузиться после быстрой прокрутки: ждём, пока все видимые загрузятся (не дольше 15 с)
  await page.waitForFunction(() => [...document.images].filter(i => i.offsetParent).every(i => i.complete), null, { timeout: 15000 }).catch(() => {});
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(rm ? 300 : 2200);
  const r = await page.evaluate(BUY => {
    const vis = e => !!(e.offsetParent || getComputedStyle(e).position === 'fixed');
    const buys = [...document.querySelectorAll('a[data-buy]')];
    const lava = [...document.querySelectorAll('a[href*="lava.top"]')];
    const sel = '[data-reveal], [data-stagger] > *, [data-pop], .deco';
    return {
      sw: document.documentElement.scrollWidth,
      h: document.documentElement.scrollHeight,
      imgs: document.images.length,
      broken: [...document.images].filter(i => i.offsetParent && !(i.complete && i.naturalWidth > 0)).map(i => i.src.split('/').pop()),
      hiddenImgs: [...document.images].filter(i => !i.offsetParent).map(i => i.src.split('/').pop()),
      buyLinks: buys.length,
      buyBad: buys.filter(a => !a.href.startsWith(BUY)).map(a => a.href),
      lavaBad: lava.filter(a => !a.href.startsWith(BUY)).map(a => a.href),
      utm: buys.every(a => a.href.includes('utm_source=qa')),
      hiddenAfterScroll: [...document.querySelectorAll(sel)].filter(e => vis(e) && +getComputedStyle(e).opacity < .99).map(e => String(e.className.baseVal ?? e.className)).slice(0, 6),
      deadline: [...document.querySelectorAll('[data-deadline]')].filter(e => !e.hidden).length,
      overflowEls: [...document.querySelectorAll('body *')].filter(e => { const b = e.getBoundingClientRect(); return b.width && b.right > innerWidth + 1 && getComputedStyle(e).position !== 'fixed' && !e.closest('.ticker, .hero__ticker, [aria-hidden=true], .sticky-buy'); }).slice(0, 5).map(e => e.tagName + '.' + String(e.className.baseVal ?? e.className).split(' ')[0]),
    };
  }, BUY);
  // картинки, скрытые вёрсткой на этой ширине (lazy, не грузятся): проверить, что файл отдаётся
  const hiddenStatus = await page.evaluate(async list => { const o = {}; for (const f of list) o[f] = (await fetch('media/' + f)).status; return o; }, r.hiddenImgs);
  const hiddenBad = Object.entries(hiddenStatus).filter(([, s]) => s !== 200).map(([f]) => f);
  let quiz = null;
  if (await page.$('.quiz')) {
    for (const q of await page.$$('.quiz__q')) { const o = await q.$$('.quiz__opt'); await o[1].click(); }
    quiz = await page.evaluate(() => ({ done: document.querySelector('.quiz').classList.contains('is-done') }));
  }
  const tabs = await page.$$('.pay__tab');
  if (tabs[1]) await tabs[1].click();
  const pay = await page.evaluate(() => [...document.querySelectorAll('.pay__panel')].map(p => p.hidden ? 0 : 1).join(''));
  const fq = await page.$('.faq__item summary'); if (fq) await fq.click();
  const faqOpen = await page.evaluate(() => document.querySelector('.faq__item')?.open);
  const events = await page.evaluate(() => (window.dataLayer || []).map(e => e.event).filter(Boolean));
  const sfx = rm ? '-rm' : '';
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}first-${w}${sfx}.png` });
  // Chrome режет fullPage-скриншот выше 16384 px (низ повторяет верх), поэтому снимаем по экранам и склеиваем
  const vh = page.viewportSize().height, H2 = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.addStyleTag({ content: '.sticky-buy{display:none!important}' });
  const tmp = out + '.parts/'; mkdirSync(tmp, { recursive: true });
  const parts = [];
  for (let y = 0, i = 0; y < H2; y += vh, i++) {
    const sy = Math.min(y, H2 - vh);
    await page.evaluate(v => scrollTo(0, v), sy); await page.waitForTimeout(120);
    const f = `${tmp}${w}-${i}.png`; await page.screenshot({ path: f }); parts.push(f + ':' + sy);
  }
  execFileSync('python3', ['-c', `import sys\nfrom PIL import Image\nW,H,o=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]\nc=Image.new('RGB',(W,H))\nfor a in sys.argv[4:]:\n  f,y=a.rsplit(':',1); c.paste(Image.open(f).convert('RGB'),(0,int(y)))\nc.save(o)`, String(w), String(H2), `${out}full-${w}${sfx}.png`, ...parts]);
  await page.evaluate(() => scrollTo(0, 0));
  const ok = r.sw === w && !r.broken.length && !hiddenBad.length && !errors.length && !r.buyBad.length && !r.lavaBad.length && r.buyLinks > 0;
  if (!ok) fail++;
  report.push({ width: w, ok, scrollWidth: r.sw, height: r.h, imgs: r.imgs, broken: r.broken, hiddenByLayout: r.hiddenImgs.length, hiddenBad, buyLinks: r.buyLinks, buyBad: r.buyBad, lavaBad: r.lavaBad, utmCarried: r.utm, deadlineShown: r.deadline, hiddenAfterScroll: r.hiddenAfterScroll, overflowEls: r.overflowEls, quiz, payPanels: pay, faqOpen, events: [...new Set(events)], errors });
  await page.close();
}
await browser.close();
console.log(JSON.stringify(report, null, 1));
process.exit(fail ? 1 : 0);
