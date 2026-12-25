# Smoke test: loads the built app in headless Chromium, collects console errors, checks boot and overflow.
# Usage: python3 -I scripts/smoke.py   (screenshots go to /tmp/render)
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / 'download' / 'IRL-Innovative-Research-Lab.html').as_uri()
RENDER_DIR = ROOT / 'build' / 'render'
RENDER_DIR.mkdir(parents=True, exist_ok=True)
errors = []


ROUTES = [('home', '#/'), ('search', '#/search?q=water'), ('login', '#/login'), ('signup', '#/signup'),
    ('pc', '#/problem-center'), ('pc-sub', '#/problem-center/submit'), ('hub', '#/innovation-hub'), ('explore', '#/explore'),
    ('orgs', '#/organizations'), ('appt', '#/appointments'), ('sp', '#/sponsorship'), ('pay', '#/payments'),
    ('docs', '#/documents'), ('ai', '#/ai-assistant'), ('knowledge', '#/knowledge'), ('news', '#/news'),
    ('messages', '#/messages'), ('notif', '#/notifications'), ('analytics', '#/analytics'), ('account', '#/account'),
    ('settings', '#/settings'), ('help', '#/help'), ('admin', '#/admin'), ('terms', '#/terms')]


def run(page, label, width, height, signed_in=False):
    page.set_viewport_size({'width': width, 'height': height})
    if signed_in:
        page.goto(URL + '#/')
        page.wait_for_timeout(1200)
        if not page.evaluate("() => !!(window.IRL && IRL.auth && IRL.auth.user())"):
            page.goto(URL + '#/login')
            page.wait_for_timeout(900)
            page.fill('#f-email', 'admin@irl.demo')
            page.fill('#f-password', 'Admin@123')
            page.click('button:has-text("Sign in")')
            page.wait_for_timeout(2200)
    for name, target in (ROUTES if signed_in else ROUTES[:4]):
        page.goto(URL + target)
        page.wait_for_timeout(1800)
        info = page.evaluate('''() => ({
          splash: !!document.getElementById('splash'),
          h1: (document.querySelector('h1') || {}).textContent || '',
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          bgLayers: document.querySelectorAll('#bg-root .dc-layer, #bg-root img, #bg-root canvas').length,
          bgImgs: document.querySelectorAll('#bg-root img').length,
          cat: (document.querySelector('.cat-switch-name') || {}).textContent || '',
          cards: document.querySelectorAll('.pcard').length,
          marks: document.querySelectorAll('mark').length,
        })''')
        print(label, name, info)
        page.screenshot(path=str(RENDER_DIR / f'{label}-{name}.jpg'), quality=60, full_page=False)


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.on('console', lambda m: errors.append('console.' + m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    # log in first (direct to the login route, like a user would)
    page.goto(URL + '#/login')
    page.wait_for_timeout(1400)
    st = page.evaluate("() => ({h: location.hash, email: document.querySelectorAll('#f-email').length, h1: (document.querySelector('h1')||{}).textContent||''})")
    print('LOGIN STATE', st)
    page.fill('#f-email', 'admin@irl.demo')
    page.fill('#f-password', 'Admin@123')
    page.click('button:has-text("Sign in")')
    page.wait_for_timeout(2200)
    run(page, 'desktop', 1280, 800, True)
    run(page, 'mobile', 375, 812, True)
    browser.close()
print('ERRORS', len(errors))
for e in errors[:25]:
    print(' ', e[:300])
sys.exit(0)
