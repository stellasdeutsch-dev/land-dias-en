---
name: verify
description: Собрать и проверить лендинг Dias English: сборка, локальный сервер на 127.0.0.1, Playwright на 390/834/1440, ссылки покупки, люди, тире.
---

# Проверка лендинга Dias English

0. Если менялись картинки: `python3 tools/landing_media.py`. Потом `python3 tools/build.py`.
1. Сервер: `python3 -m http.server 8705 --bind 127.0.0.1 --directory gh` (в фоне).
2. `node qa/shoot.mjs` (390, 834, 1440). Норма: у всех `ok: true`, `scrollWidth` равен ширине, `broken: []`, `hiddenBad: []`, `errors: []`, `buyBad: []`, `lavaBad: []`, `utmCarried: true`, `hiddenAfterScroll: []`, мини-тест проходится, `payPanels` переключается.
   Скриншоты: `qa/full-<w>.png` (склеены по экранам: Chrome режет fullPage выше 16384 px), `qa/first-<w>.png`. Смотреть глазами: наложения, обрезанный текст, висячие слова.
3. `node qa/shoot.mjs http://127.0.0.1:8705/ 390,1440 reduce`: то же при prefers-reduced-motion.
4. `node qa/iab.mjs`: плашка Instagram видна, закреплённая кнопка включается и прячется у тарифа.
5. `python3 qa/people-check.py`: люди только Диас, только из `~/dias/shared/dias-photos-web`.
6. `grep -c "[$(printf '—«»')]" content.en.json gh/index.html gh/assets/app.js gh/assets/style.css` везде 0. Слов про игры, ₽, $, ₸, “в месяц” нет.
7. Картинки: `find gh/media -name '*.webp' -size +250k` пусто.

Звук не включать, Playwright только с `--mute-audio`. Не публиковать и не коммитить без владельца.
