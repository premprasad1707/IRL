# Converts the reviewed JPEG wallpapers to compressed WebP in three sizes (desktop, mobile, thumbnail)
# and records the sizes so the build script can embed them. Usage: python3 -I scripts/make_webp.py
import json
import os
from PIL import Image

ROOT = '/home/z/my-project'
SRC = os.path.join(ROOT, 'assets', 'wallpapers_raw')
DST = os.path.join(ROOT, 'assets', 'wallpapers_webp')
REPORT = os.path.join(ROOT, 'assets', 'wallpaper_webp.json')
# (max width, max height, quality) per variant; thumbnails use the wide framing of the desktop file
SIZES = {'desktop': (1600, 906, 62), 'mobile': (560, 990, 56), 'thumb': (320, 570, 52)}

os.makedirs(DST, exist_ok=True)
for f in os.listdir(DST):
    os.remove(os.path.join(DST, f))

themes = sorted(f[:-len('_desktop.jpg')] for f in os.listdir(SRC) if f.endswith('_desktop.jpg'))
out = {}
for theme in themes:
    sources = {'desktop': f'{theme}_desktop.jpg', 'thumb': f'{theme}_desktop.jpg', 'mobile': f'{theme}_mobile.jpg'}
    out[theme] = {}
    for target, (w, h, q) in SIZES.items():
        im = Image.open(os.path.join(SRC, sources[target])).convert('RGB')
        im.thumbnail((w, h), Image.LANCZOS)
        path = os.path.join(DST, f'{theme}_{target}.webp')
        im.save(path, 'WEBP', quality=q, method=6)
        hist = Image.open(path).convert('L').histogram()
        nonwhite = 1 - hist[250] / sum(hist)
        out[theme][target] = {'file': os.path.basename(path), 'bytes': os.path.getsize(path), 'size': list(im.size), 'nonwhite': round(nonwhite, 4)}
        assert os.path.getsize(path) > 1500 and nonwhite > 0.05, (theme, target, out[theme][target])
total = sum(v['bytes'] for t in out.values() for v in t.values())
for theme, vs in out.items():
    print(theme.ljust(20), '  '.join(f"{k} {v['size'][0]}x{v['size'][1]} {v['bytes'] // 1024}KB nw={v['nonwhite']}" for k, v in vs.items()))
print('themes', len(out), 'files', sum(len(vs) for vs in out.values()), 'raw MB', round(total / 1048576, 2), 'base64 MB', round(total * 4 / 3 / 1048576, 2))
json.dump(out, open(REPORT, 'w'), indent=1)
