# Builds the single self-contained IRL web app: head + injected assets + all JS parts + tail.
# Usage: python3 -I scripts/build_irl.py   (writes download/IRL-Innovative-Research-Lab.html and build/*)
# Source parts live in src/irl and are concatenated in file-name order inside ONE <script> block, so every
# part shares the top-level constants. Wallpapers (WebP), icon paths and demo password hashes are injected as data.
import base64
import glob
import hashlib
import json
import os
import re
import zipfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SRC = os.path.join(ROOT, 'src', 'irl')
BUILD = os.path.join(ROOT, 'build')
OUT = os.path.join(ROOT, 'download', 'IRL-Innovative-Research-Lab.html')
LUCIDE = os.path.join(ROOT, 'assets', 'idx_lucide', 'pkg', 'package', 'icon-nodes.json')
# older icon names still used in the sources -> current Lucide names of the bundled package
ALIAS = {
    'home': 'house', 'building-2': 'building', 'circle-help': 'circle-question-mark', 'help-circle': 'circle-question-mark',
    'circle-alert': 'circle-exclamation-point', 'alert-circle': 'circle-exclamation-point', 'alert-triangle': 'triangle-exclamation-point',
    'triangle-alert': 'triangle-exclamation-point', 'shield-alert': 'shield-exclamation-point', 'waves': 'waves-horizontal',
    'pie-chart': 'chart-pie', 'bar-chart': 'chart-column', 'bar-chart-2': 'chart-column', 'bar-chart-3': 'chart-column',
    'trash-2': 'trash', 'filter': 'funnel', 'check-circle': 'circle-check', 'check-circle-2': 'circle-check', 'x-circle': 'circle-x',
    'more-horizontal': 'ellipsis', 'more-vertical': 'ellipsis-vertical', 'edit': 'pencil', 'pencil-alt': 'pencil', 'save': 'download',
}
# names offered in the admin icon picker (must exist after alias mapping)
EXTRA_ICONS = ['house', 'building', 'circle-question-mark', 'droplets', 'wind', 'sprout', 'paw-print', 'zap', 'car', 'globe', 'recycle', 'heart-pulse', 'graduation-cap', 'wheat', 'shield', 'network', 'microscope', 'flask-conical', 'leaf', 'wheat-off', 'fish', 'sailboat', 'big-wave', 'waves-horizontal', 'anchor', 'stethoscope', 'recycle', 'factory', 'train-front', 'bus', 'sprout', 'sun', 'utensils', 'siren', 'landmark', 'briefcase', 'graduation-cap', 'heart-handshake', 'cpu', 'lightbulb', 'telescope', 'rocket', 'atom', 'bug', 'cctv', 'package', 'ship', 'truck', 'anchor', 'dumbbell', 'book-open', 'wrench', 'scale', 'hand-coins', 'badge-indian-rupee', 'coins', 'wallet', 'banknote', 'receipt', 'calendar-days', 'clipboard-check', 'file-text', 'image', 'video', 'folder', 'users', 'user', 'user-check', 'bell', 'mail', 'phone', 'map-pin', 'message-circle', 'newspaper', 'megaphone', 'activity', 'chart-pie', 'chart-column', 'chart-line', 'trending-up', 'target', 'award', 'star', 'flag', 'tag', 'shield-check', 'lock', 'key-round', 'database', 'code', 'settings', 'sliders-horizontal', 'search', 'zoom-in', 'info', 'circle-check', 'triangle-exclamation-point', 'circle-exclamation-point', 'octagon-exclamation-point', 'sparkles', 'bot', 'bot-message-square', 'wand-sparkles', 'git-branch', 'git-commit-horizontal', 'history', 'list-checks', 'layers', 'archive', 'scroll-text', 'signpost', 'milestone', 'handshake', 'qr-code', 'printer', 'share-2', 'thumbs-up', 'tornado', 'cloud-sun', 'thermometer', 'droplet', 'salad']

os.makedirs(BUILD, exist_ok=True)
os.makedirs(os.path.dirname(OUT), exist_ok=True)

parts = sorted(glob.glob(os.path.join(SRC, '*.js')))
js_src = [(os.path.basename(f), open(f, encoding='utf-8').read()) for f in parts]
all_js = '\n'.join(s for _, s in js_src)

# ---- icons: every quoted literal that is an icon name (dashed names, or plain names in an icon context) ----
used = set(EXTRA_ICONS)
quoted = set(re.findall(r"""['"]([a-z0-9]+(?:-[a-z0-9]+)+)['"]""", all_js))
used |= set(re.findall(r"""(?:icon|ic|IRL\.icon)\s*[\(:=]\s*['"]([a-z0-9-]+)['"]""", all_js))
used |= set(re.findall(r"""\.icon\s*===?\s*['"]([a-z0-9-]+)['"]""", all_js))
if os.path.isfile(LUCIDE):
    lucide = json.load(open(LUCIDE, encoding='utf-8'))
    def resolve(name):
        n = ALIAS.get(name, name)
        return n if n in lucide else None
    def svg_inner(nodes):
        return ''.join('<' + tag + ''.join(f' {k}="{str(v).replace(chr(34), "&quot;")}"' for k, v in attrs.items()) + '/>' for tag, attrs in nodes)
    used |= {q for q in quoted if resolve(q)}
    icons = {}
    unresolved = set()
    for name in sorted(used):
        r = resolve(name)
        if not r:
            unresolved.add(name)
            continue
        icons[name] = svg_inner(lucide[r])
        icons.setdefault(r, icons[name])
else:
    if not os.path.isfile(OUT):
        raise FileNotFoundError(f'Lucide icon data is missing: {LUCIDE}; build the app once with the bundled icon package or provide the existing HTML output.')
    old_html = open(OUT, encoding='utf-8').read()
    match = re.search(r'window\.IRL=(\{.*?\});\s*</script>', old_html, re.S)
    if not match:
        raise ValueError(f'Could not read the embedded icon data from {OUT}')
    icons = json.loads(match.group(1)).get('__ICONS__', {})
    unresolved = used.difference(icons)
print('icons', len(icons), 'unresolved', sorted(unresolved), 'bytes', sum(len(v) for v in icons.values()))

# ---- wallpapers (WebP data URIs) ----
wallpapers = {}
for theme, variants in json.load(open(os.path.join(ROOT, 'assets', 'wallpaper_webp.json'))).items():
    wallpapers[theme] = {}
    for variant, meta in variants.items():
        raw = open(os.path.join(ROOT, 'assets', 'wallpapers_webp', meta['file']), 'rb').read()
        assert hashlib.md5(raw).hexdigest() and len(raw) == meta['bytes'], meta
        wallpapers[theme][variant] = 'data:image/webp;base64,' + base64.b64encode(raw).decode('ascii')

hashes = json.load(open(os.path.join(ROOT, 'assets', 'demo_hash.json'), encoding='utf-8'))
inject = 'window.IRL=' + json.dumps({'__WALLPAPERS__': wallpapers, '__ICONS__': icons, '__DEMO_HASHES__': hashes}, ensure_ascii=False, separators=(',', ':')) + ';'
open(os.path.join(BUILD, 'inject.js'), 'w', encoding='utf-8').write(inject)
app_js = '\n'.join(s for _, s in js_src)
open(os.path.join(BUILD, 'app.js'), 'w', encoding='utf-8').write(app_js)
print('inject MB', round(len(inject.encode()) / 1048576, 2), 'app JS KB', round(len(app_js) / 1024))

head = open(os.path.join(SRC, '00_head.html'), encoding='utf-8').read()
tail = open(os.path.join(SRC, '99_tail.html'), encoding='utf-8').read()
# the main script must never contain "</script" (would end the block early)
assert '</script' not in app_js.lower() and '</script' not in inject.lower()
html = head + '\n<script>\n' + inject + '\n</script>\n<script>\n' + app_js + '\n</script>\n' + tail
assert html.count('<script') == html.count('</script>'), (html.count('<script'), html.count('</script>'))
open(OUT, 'w', encoding='utf-8').write(html)
print('routes', len(re.findall(r'R\.add\(', app_js)), 'html MB', round(os.path.getsize(OUT) / 1048576, 2))

# ---- wallpaper asset pack (same images, plus a manifest) ----
manifest = {
    'product': 'IRL – Innovative Research Lab', 'purpose': 'Dynamic category wallpaper system (Section 6)', 'format': 'WebP',
    'variants': {'desktop': 'wide, used when the viewport is landscape', 'mobile': 'tall, used on phones and portrait screens', 'thumb': 'lazy-loaded on category cards and tiles'},
    'themes': {t: {'files': {v: m['file'] for v, m in vs.items()}, 'size': {v: m['size'] for v, m in vs.items()}} for t, vs in json.load(open(os.path.join(ROOT, 'assets', 'wallpaper_webp.json'))).items()},
}
with zipfile.ZipFile(os.path.join(os.path.dirname(OUT), 'IRL-wallpapers.zip'), 'w', zipfile.ZIP_DEFLATED) as z:
    for theme, variants in json.load(open(os.path.join(ROOT, 'assets', 'wallpaper_webp.json'))).items():
        for variant, meta in variants.items():
            z.write(os.path.join(ROOT, 'assets', 'wallpapers_webp', meta['file']), 'wallpapers/' + meta['file'])
    z.writestr('themes.json', json.dumps(manifest, indent=1, ensure_ascii=False))
print('zip KB', round(os.path.getsize(os.path.join(os.path.dirname(OUT), 'IRL-wallpapers.zip')) / 1024))
