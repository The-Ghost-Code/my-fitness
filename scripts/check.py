"""Dependency-free static smoke checks; requires Node.js on PATH."""
import json
import re
import subprocess
from pathlib import Path
from html.parser import HTMLParser

ROOT = Path(__file__).resolve().parents[1]
class Scripts(HTMLParser):
    def __init__(self):
        super().__init__(); self.active = False; self.current = ''; self.items = []
    def handle_starttag(self, tag, attrs):
        if tag == 'script' and not dict(attrs).get('src'):
            self.active = True; self.current = ''
    def handle_data(self, data):
        if self.active: self.current += data
    def handle_endtag(self, tag):
        if tag == 'script' and self.active:
            self.items.append(self.current); self.active = False

def check_js(path):
    subprocess.run(['node', '--check', str(path)], check=True)
    print('JS syntax OK:', path.name)

for name in ('theme.js', 'storage.js', 'tracker.js', 'routines.js', 'profile.js', 'timer.js', 'reminders.js', 'supplement-catalog.js', 'supplements.js', 'updates.js', 'sw.js'):
    check_js(ROOT / name)
parser = Scripts(); parser.feed((ROOT / 'index.html').read_text(encoding='utf-8'))
for i, script in enumerate(parser.items):
    subprocess.run(['node', '--check'], input=script.encode('utf-8'), check=True)
    print('JS syntax OK:', f'inline-{i}')
manifest = json.loads((ROOT / 'manifest.webmanifest').read_text(encoding='utf-8'))
for icon in manifest['icons']:
    assert (ROOT / icon['src']).is_file(), icon['src']
worker = (ROOT / 'sw.js').read_text(encoding='utf-8')
assets = re.search(r'const ASSETS\s*=\s*\[(.*?)\]', worker, re.S)
assert assets, 'Asset list not found; update check if worker structure changes'
for asset in re.findall(r"['\"]([^'\"]+)['\"]", assets.group(1)):
    assert (ROOT / asset).exists(), asset
print('Manifest icons and service worker assets exist.')
print('PASS: static checks only; no browser or iPhone testing performed.')
