# Walks every route signed-in and anon, printing per-route render errors with labels.
# Usage: python3 -I scripts/walk.py
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / 'download' / 'IRL-Innovative-Research-Lab.html').as_uri()
ROUTES = ['/', '/login', '/signup', '/problem-center', '/problem-center/submit', '/problem-center/moderation',
    '/innovation-hub', '/innovation-hub/new', '/explore', '/organizations', '/organizations/ORG-2026-0001',
    '/organizations/manage', '/appointments', '/appointments/new', '/appointments/slots', '/appointments/APT-2026-0001',
    '/sponsorship', '/sponsorship/opportunities/SPN-2026-0001', '/sponsorship/apply', '/sponsorship/applications/SPA-2026-0001',
    '/sponsorship/manage', '/payments', '/payments/checkout', '/payments/transactions/PAY-2026-0001',
    '/documents', '/documents/DOC-2026-0001', '/ai-assistant', '/knowledge', '/knowledge/KNW-2026-0001',
    '/news', '/news/POST-2026-0001', '/news/new', '/messages', '/messages/CON-2026-0001', '/notifications',
    '/analytics', '/account', '/account?item=payments', '/settings', '/help', '/terms', '/privacy', '/support',
    '/support-talent', '/search?q=water', '/problems/PRB-2026-0001', '/projects/PRJ-2026-0001', '/admin', '/verify']

with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={'width': 1280, 'height': 800})
    seen = []
    def on_console(m):
        if m.type == 'error':
            seen.append((page.evaluate('() => location.hash'), m.text[:160]))
    page.on('console', on_console)
    page.goto(URL + '#/login'); page.wait_for_timeout(1200)
    page.fill('#f-email', 'admin@irl.demo'); page.fill('#f-password', 'Admin@123')
    page.click('button:has-text("Sign in")'); page.wait_for_timeout(2200)
    print('signed in:', page.evaluate('() => !!(window.IRL && IRL.auth && IRL.auth.user())'))
    for r in ROUTES:
        before = len(seen)
        page.goto(URL + '#' + r)
        page.wait_for_timeout(650)
        new = seen[before:]
        h1 = page.evaluate("() => (document.querySelector('h1') || {}).textContent || ''")
        ov = page.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
        print(('ERR ' if new else 'ok  ') + r + ' | h1=' + h1[:42] + (' | ov=' + str(ov) if ov else '') + (' | ' + new[0][1][:90] if new else ''))
    b.close()
