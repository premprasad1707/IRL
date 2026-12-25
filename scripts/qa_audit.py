from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / "download" / "IRL-Innovative-Research-Lab.html").as_uri()

ROUTES = [
    "/", "/login", "/signup", "/problem-center", "/problem-center/submit",
    "/problem-center/moderation", "/innovation-hub", "/innovation-hub/new",
    "/explore", "/organizations", "/organizations/ORG-2026-0001",
    "/organizations/manage", "/appointments", "/appointments/new",
    "/appointments/slots", "/appointments/APT-2026-0001", "/sponsorship",
    "/sponsorship/opportunities/SPN-2026-0001", "/sponsorship/apply",
    "/sponsorship/applications/SPA-2026-0001", "/sponsorship/manage",
    "/payments", "/payments/checkout", "/payments/transactions/PAY-2026-0001",
    "/documents", "/documents/DOC-2026-0001", "/ai-assistant", "/knowledge",
    "/knowledge/KNW-2026-0001", "/news", "/news/POST-2026-0001", "/news/new",
    "/messages", "/messages/CON-2026-0001", "/notifications", "/analytics",
    "/account", "/account?item=payments", "/settings", "/help", "/terms",
    "/privacy", "/support", "/support-talent", "/search?q=water",
    "/problems/PRB-2026-0001", "/projects/PRJ-2026-0001", "/admin", "/verify",
]

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 800})
    console_errors = []
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: console_errors.append(str(e)))

    page.goto(URL + "#/login")
    page.wait_for_timeout(800)
    page.fill("#f-email", "admin@irl.demo")
    page.fill("#f-password", "Admin@123")
    page.click("button:has-text('Sign in')")
    page.wait_for_timeout(1600)

    discovered_buttons = 0
    discovered_icons = 0
    overflow_pages = []
    render_failures = []

    for route in ROUTES:
        page.goto(URL + "#" + route)
        page.wait_for_timeout(550)
        state = page.evaluate("""() => ({
            buttons: document.querySelectorAll('button').length,
            icons: document.querySelectorAll('svg').length,
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            h1: (document.querySelector('h1') || {}).textContent || '',
            emptyError: !!document.querySelector('.callout-danger')
        })""")
        discovered_buttons += state["buttons"]
        discovered_icons += state["icons"]
        if state["overflow"] > 0:
            overflow_pages.append(route)
        if state["emptyError"]:
            render_failures.append(route)

    page.set_viewport_size({"width": 1280, "height": 800})
    page.goto(URL + "#/")
    page.wait_for_timeout(700)
    before = page.evaluate("() => document.documentElement.dataset.mode")
    page.click("#mode-btn")
    page.wait_for_timeout(250)
    mode_state = page.evaluate("""() => ({
        mode: document.documentElement.dataset.mode,
        persisted: localStorage.getItem('irl.mode'),
        crescentPath: document.querySelector('#mode-btn svg path')?.getAttribute('d') || ''
    })""")

    page.set_viewport_size({"width": 375, "height": 812})
    page.goto(URL + "#/search?q=qzvmpx123")
    page.wait_for_timeout(900)
    fallback = page.evaluate("""() => ({
        link: [...document.querySelectorAll('a')].find(a => a.textContent.includes('Search Google externally'))?.href || null,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    })""")

    tablet_overflow = []
    for route in ["/", "/search?q=water", "/problem-center", "/account", "/admin"]:
        page.set_viewport_size({"width": 768, "height": 1024})
        page.goto(URL + "#" + route)
        page.wait_for_timeout(550)
        overflow = page.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
        if overflow > 0:
            tablet_overflow.append(route)

    browser.close()

print("ROUTES", len(ROUTES))
print("BUTTON_DOM_VISITS", discovered_buttons)
print("ICON_DOM_VISITS", discovered_icons)
print("OVERFLOW", overflow_pages)
print("RENDER_FAILURES", render_failures)
print("CONSOLE_ERRORS", len(console_errors))
print("MODE_BEFORE", before)
print("MODE_STATE", mode_state)
print("EXTERNAL_FALLBACK", fallback)
print("TABLET_OVERFLOW", tablet_overflow)
