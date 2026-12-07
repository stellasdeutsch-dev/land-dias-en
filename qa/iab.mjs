// Плашка встроенного браузера Instagram и закреплённая кнопка: node qa/iab.mjs [base]
// Открывает страницу с user agent Instagram на 390, проверяет плашку, кнопки "Открыть в Safari/Chrome" и закреплённую кнопку покупки.
import { fileURLToPath } from 'node:url';
import { chromium } from '/Users/shyngysnarseyit/Downloads/alterna/pdf-guides/node_modules/playwright/index.mjs';
const base = process.argv[2] || 'http://127.0.0.1:8705/';
const out = fileURLToPath(new URL('./', import.meta.url));
const b = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
const ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0 (iPhone15,2; iOS 18_1; ru_RU)';
const p = await b.newPage({ viewport: { width: 390, height: 844 }, userAgent: ua });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(base, { waitUntil: 'networkidle' });
await p.waitForTimeout(1200);
const iab = await p.evaluate(() => { const el = document.querySelector('.iab'); return el ? { shown: !!el.offsetParent, text: el.innerText.replace(/\s+/g, ' ').slice(0, 160), btns: [...el.querySelectorAll('a,button')].map(x => (x.getAttribute('href') || x.dataset.br || '').slice(0, 40)) } : null; });
await p.screenshot({ path: out + 'iab-390.png' });
await p.evaluate(() => scrollTo(0, document.querySelector('#ep2').offsetTop)); await p.waitForTimeout(900);
const sticky = await p.evaluate(() => { const s = document.querySelector('.sticky-buy'); return s && { on: s.classList.contains('is-on'), href: s.querySelector('a').href.slice(0, 70) }; });
await p.screenshot({ path: out + 'sticky-390.png' });
await p.evaluate(() => scrollTo(0, document.querySelector('#offers').offsetTop)); await p.waitForTimeout(900);
const stickyNearOffer = await p.evaluate(() => document.querySelector('.sticky-buy').classList.contains('is-on'));
console.log(JSON.stringify({ iab, sticky, stickyHiddenNearOffer: !stickyNearOffer, errors: errs }, null, 1));
await b.close();
