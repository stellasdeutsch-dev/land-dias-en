"""Картинки, которые лендинг Dias English добавляет к шаблону 04.
Пишет новые webp в gh/media/, заново считает gh/assets/sizes.js по всем файлам в gh/media/
и дописывает людей в gh/media/PEOPLE.md (только Диас, только из ~/dias/shared/dias-photos-web/).
Запуск: python3 tools/landing_media.py
"""
from PIL import Image, ImageOps
import os, json, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'gh', 'media')
CAP = os.path.expanduser('~/dias/2/past-simple/capture/%s.png')          # реальные снимки публичных страниц Notion Dias English (Playwright, 390 px, x3)
DIAS = os.path.expanduser('~/dias/shared/dias-photos-web/dias-IMG_%s.webp')


def save(im, name, maxw, q=80):
    im = im.convert('RGB')
    if im.width > maxw:
        im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    path = os.path.join(OUT, name + '.webp')
    im.save(path, 'WEBP', quality=q, method=6)
    while os.path.getsize(path) > 250 * 1024 and q > 50:
        q -= 6
        im.save(path, 'WEBP', quality=q, method=6)
    return path


# Снимки Notion с телефона
shots = {
    # первый экран: верх дорожной карты A0-A1 (заголовок, “Для кого”, “Итог”, “Нагрузка”), кадр 3:4
    'shot-m-roadmap': ('m-roadmap-0', (0, 0, 1170, 1560), 600),
    # галерея: целый экран телефона
    'shot-m-hub-m': ('m-home-a2-0', None, 520),
    'shot-m-lexika-m': ('m-lexika-1', None, 520),
    'shot-m-gemini-m': ('m-gemini-0', None, 520),
}
for name, (src, box, w) in shots.items():
    im = Image.open(CAP % src)
    if box:
        im = im.crop(box)
    save(im, name, w)

# Фото Диаса: целиком, со своим фоном, без вырезки (только поворот по EXIF и уменьшение)
people = {
    'en-photo-study': '2054',   # у окна с ноутбуком, вечер
    'en-photo-langs': '1690',   # у Колизея
}
for name, num in people.items():
    im = ImageOps.exif_transpose(Image.open(DIAS % num))
    save(im, name, 800, q=78)

# sizes.js по всем картинкам
sizes = {}
for f in sorted(glob.glob(os.path.join(OUT, '*.webp'))):
    with Image.open(f) as im:
        sizes[os.path.basename(f)[:-5]] = [im.width, im.height]
with open(os.path.join(ROOT, 'gh', 'assets', 'sizes.js'), 'w') as fh:
    fh.write('window.MEDIA_SIZES = ' + json.dumps(sizes) + ';\n')

# PEOPLE.md: только Диас, строки для /tr/ убраны (вариации TR в этой копии нет)
pp = os.path.join(OUT, 'PEOPLE.md')
rows = [l for l in open(pp, encoding='utf-8').read().splitlines() if l.startswith('| en-')]
have = {r.split('|')[1].strip() for r in rows}
for name, num in people.items():
    if name + '.webp' not in have:
        rows.append(f'| {name}.webp | ~/dias/shared/dias-photos-web/dias-IMG_{num}.webp | Диас |')
head = ['# Люди на картинках лендинга Dias English', '',
        'Только Диас. Источник каждого фото: ~/dias/shared/dias-photos-web/. Людей не вырезаем: все фото целые, со своим фоном.', '',
        '| Файл на сайте | Исходный файл | Кто |', '|---|---|---|']
open(pp, 'w', encoding='utf-8').write('\n'.join(head + rows) + '\n')
print('ok:', len(sizes), 'картинок в sizes.js;', len(rows), 'строк в PEOPLE.md')
