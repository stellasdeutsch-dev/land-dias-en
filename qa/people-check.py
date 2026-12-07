"""Проверяет, что на лендинге люди только Диас и только из ~/dias/shared/dias-photos-web (по gh/media/PEOPLE.md и картинкам в content.en.json).
Скриншоты Notion (shot-*) людей не содержат и в проверку не входят."""
import json, re, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
who = {}
for line in open(os.path.join(ROOT, 'gh/media/PEOPLE.md')):
    m = re.match(r'\| (\S+)\.webp \| (.+?) \| (\S+) \|', line)
    if m: who[m.group(1)] = (m.group(3), m.group(2))
KEYS = ('img', 'photo', 'silhouette', 'person', 'peekLeft', 'peekRight', 'peek', 'objTop', 'objBottom', 'bg', 'newspaper', 'shot', 'pill', 'laptop', 'plane', 'thumb', 'avatar')
def imgs(o):
    if isinstance(o, dict):
        for k, v in o.items():
            if k in KEYS and isinstance(v, str): yield v
            else: yield from imgs(v)
    elif isinstance(o, list):
        for v in o: yield from imgs(v)
C = json.load(open(os.path.join(ROOT, 'content.en.json')))
used = sorted(set(imgs(C)))
people = [u for u in used if u in who]
unknown = [u for u in used if u not in who and not u.startswith('shot-') and u.startswith('en-')]
wrong = [u for u in people if who[u][0] != 'Диас']
src_bad = [u for u in people if not who[u][1].startswith('~/dias/shared/dias-photos-web')]
print(f'картинок в контенте {len(used)}, с людьми {len(people)}, все Диас: {not wrong}, все из ~/dias/shared/dias-photos-web: {not src_bad}, без записи в PEOPLE.md: {unknown or "нет"}')
if wrong or src_bad or unknown:
    print('  ошибки:', wrong, src_bad, unknown); sys.exit(1)
