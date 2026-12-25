# Lists class names used in the page sources that have no rule in the style sheets (head + tail).
# Usage: python3 -I scripts/css_gap.py
import glob
import os
import re

ROOT = '/home/z/my-project'
SRC = os.path.join(ROOT, 'src', 'irl')
css = ''
for f in ('00_head.html', '99_tail.html'):
    p = os.path.join(SRC, f)
    if os.path.exists(p):
        css += open(p, encoding='utf-8').read()
defined = set(re.findall(r'\.([a-zA-Z_][\w-]*)', re.sub(r'<script.*?</script>', '', css, flags=re.S)))
used = set()
for p in sorted(glob.glob(os.path.join(SRC, '*.js'))):
    s = open(p, encoding='utf-8').read()
    used |= set(re.findall(r'class="([^"]*)"', s))
    used |= set(re.findall(r'className\s*=\s*[`\'"]([^`\'"]*)', s))
    used |= set(re.findall(r'class="\$\{[^}]*\}\s*([^"]*)"', s))
split = set()
for c in used:
    for w in re.split(r'[\s${}?:|]+', c):
        if re.fullmatch(r'[a-zA-Z_][\w-]*', w):
            split.add(w)
missing = sorted(split - defined - {'class'})
print('used', len(split), 'defined', len(defined), 'missing', len(missing))
print(' '.join(missing))
