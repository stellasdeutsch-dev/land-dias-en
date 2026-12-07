"""Собирает лендинг Dias English из content.en.json одной командой: пишет gh/index.html.
Разметка блоков в gh/assets/app.js, стили в gh/assets/style.css.
Запуск: python3 tools/build.py
"""
import json, os, html
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GH = os.path.join(ROOT, 'gh')
ICON = ("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22%3E%3Crect width=%2224%22 height=%2224%22 rx=%225%22 fill=%22%23ff3f7c%22/%3E"
        "%3Ctext x=%2212%22 y=%2217%22 font-family=%22Arial%22 font-weight=%22700%22 font-size=%2214%22 fill=%22%23fff%22 text-anchor=%22middle%22%3ED%3C/text%3E%3C/svg%3E")
PAGE = """<!doctype html>
<html lang="ru" data-version="ad" data-base="">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:type" content="website">
<meta property="og:image" content="media/shot-d-hub.webp">
<meta name="theme-color" content="#000000">
<link rel="icon" href="{icon}">
<link rel="preload" href="assets/fonts/OldStandardTT-n400-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="media/hero-bg.webp" as="image">
<link rel="stylesheet" href="assets/fonts.css">
<link rel="stylesheet" href="assets/style.css">
<script>window.CONTENT = {data};</script>
<script src="assets/sizes.js" defer></script>
<script src="assets/qrcode.js" defer></script>
<script src="assets/app.js" defer></script>
</head>
<body>
<div id="app"></div>
<noscript><p style="padding:24px">Для этой страницы нужен JavaScript. Купить Dias English: <a style="color:#fff" href="{buy}">купить на lava.top</a>.</p></noscript>
</body>
</html>
"""
data = json.load(open(os.path.join(ROOT, 'content.en.json'), encoding='utf-8'))
blob = json.dumps(data, ensure_ascii=False).replace('</', '<\\/')
meta = data['meta']
page = PAGE.format(title=html.escape(meta['title']), desc=html.escape(meta['description']), icon=ICON, data=blob, buy=html.escape(data['links']['buy']))
open(os.path.join(GH, 'index.html'), 'w', encoding='utf-8').write(page)
print('ok: gh/index.html,', len(data['blocks']), 'блоков')
