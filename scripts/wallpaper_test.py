# Acceptance test for Section 6 (dynamic category wallpapers): no-reload switching, fade, accents, >=5 categories.
# Usage: python3 -I scripts/wallpaper_test.py
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / 'download' / 'IRL-Innovative-Research-Lab.html').as_uri()
with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={'width': 1280, 'height': 800})
    page.goto(URL + '#/problem-center')
    page.wait_for_timeout(1600)
    themes = []
    for i in range(6):
        state = page.evaluate('''() => ({
          cat: document.documentElement.dataset.cat || '',
          accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(),
          grad: getComputedStyle(document.documentElement).getPropertyValue('--grad-a').trim(),
          bgImg: (document.querySelector('#bg-root img') || {}).src ? String(document.querySelector('#bg-root img').src).slice(5, 40) : '',
          layers: document.querySelectorAll('#bg-root .dc-layer').length,
        })''')
        themes.append(state)
        # click the next category tile in the strip (no reload)
        page.evaluate('''(i) => { const tiles = document.querySelectorAll('.cat-strip .cat-tile'); tiles[i % tiles.length].click(); }''', i + 1)
        page.wait_for_timeout(900)
    distinct = len(set((t['cat'], t['grad']) for t in themes))
    print('distinct theme states:', distinct)
    for t in themes:
        print(' ', t)
    print('RELOAD CHECK:', page.evaluate('() => performance.getEntriesByType("navigation").length'), 'navigation(s) (1 = no reload)')
    b.close()
