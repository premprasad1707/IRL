# Packages all source code + assets into download/IRL-source-code.zip
# Usage: python3 -I scripts/make_source_zip.py
import os
import zipfile

ROOT = '/home/z/my-project'
OUT = os.path.join(ROOT, 'download', 'IRL-source-code.zip')
INCLUDE_DIRS = {
    'src/irl': 'src/irl',
    'scripts': 'scripts',
    'assets/wallpapers_webp': 'assets/wallpapers_webp',
}
INCLUDE_FILES = [
    'download/IRL-Innovative-Research-Lab.html',
    'assets/wallpaper_webp.json',
    'assets/demo_hash.json',
    'assets/gen_log.jsonl',
    'download/README.md',
    'upload/Pasted Content_1797822218097.txt',
]
SKIP_EXT = ('.pyc', '.log.out')

count = 0
total = 0
with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    for src_dir, arc_dir in INCLUDE_DIRS.items():
        base = os.path.join(ROOT, src_dir)
        for dirpath, dirnames, filenames in os.walk(base):
            dirnames.sort()
            for fn in sorted(filenames):
                if fn.endswith(SKIP_EXT) or fn == 'inject.js' or fn == 'app.js':
                    continue
                full = os.path.join(dirpath, fn)
                rel = os.path.relpath(full, ROOT)
                z.write(full, rel)
                count += 1
                total += os.path.getsize(full)
    for rel in INCLUDE_FILES:
        full = os.path.join(ROOT, rel)
        if os.path.exists(full):
            z.write(full, rel)
            count += 1
            total += os.path.getsize(full)
print('files', count, 'raw MB', round(total / 1048576, 2), 'zip KB', round(os.path.getsize(OUT) / 1024, 1))
with zipfile.ZipFile(OUT) as z:
    names = z.namelist()
    print('top dirs:', sorted(set(n.split('/')[0] for n in names)))
    print('src files:', len([n for n in names if n.startswith('src/irl/')]))
