# Landing page check: waits longer, prints what the home route actually rendered.
# Usage: python3 -I scripts/home_check.py
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / 'download' / 'IRL-Innovative-Research-Lab.html').as_uri()
RENDER_DIR = ROOT / 'build' / 'render'
RENDER_DIR.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={'width': 1280, 'height': 800})
    errs = []
    page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.goto(URL + '#/')
    for t in (1000, 3000, 6000):
        page.wait_for_timeout(t if t == 1000 else t - 1000 if t == 3000 else 3000)
        info = page.evaluate('''() => ({ h1: (document.querySelector('h1') || {}).textContent || '', sections: document.querySelectorAll('.landing-section').length, catCards: document.querySelectorAll('.cat-card').length, heroImgs: document.querySelectorAll('.landing-hero img').length, errorBox: document.querySelectorAll('.callout-danger').length, view: (document.getElementById('view') || {}).childElementCount })''')
        print(t, 'ms', info)
    page.screenshot(path=str(RENDER_DIR / 'desktop-home-late.jpg'), quality=60)
    b.close()
print('errors', errs[:5])
