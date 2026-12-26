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
    carousel_failures = []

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

    carousel_page = browser.new_page(viewport={"width": 1280, "height": 800})
    carousel_page.goto(URL + "#/")
    carousel_page.wait_for_selector(".cat-strip .cat-card", timeout=10000)
    carousel_desktop = carousel_page.evaluate("""() => {
        const strip = document.querySelector('.cat-strip');
        const bounds = strip.getBoundingClientRect();
        const visible = [...strip.children].filter(card => {
            const cardBounds = card.getBoundingClientRect();
            return cardBounds.left >= bounds.left - 1 && cardBounds.right <= bounds.right + 1;
        }).length;
        return {visible, total: strip.children.length, clientWidth: strip.clientWidth, scrollWidth: strip.scrollWidth};
    }""")
    if carousel_desktop["visible"] != 3 or carousel_desktop["scrollWidth"] <= carousel_desktop["clientWidth"]:
        carousel_failures.append("Desktop should show three focus areas and allow horizontal scrolling")
    carousel_page.click('[data-cat-scroll="1"]')
    carousel_page.wait_for_timeout(350)
    desktop_advanced = carousel_page.locator(".cat-strip").evaluate("(strip) => strip.scrollLeft > 0")
    carousel_page.locator(".cat-strip").evaluate("(strip) => strip.scrollLeft = 0")
    before = page.evaluate("() => document.documentElement.dataset.mode")
    page.click("#mode-btn")
    page.wait_for_timeout(250)
    mode_state = page.evaluate("""() => ({
        mode: document.documentElement.dataset.mode,
        persisted: localStorage.getItem('irl.mode'),
        crescentPath: document.querySelector('#mode-btn svg path')?.getAttribute('d') || ''
    })""")

    mobile_carousel_page = browser.new_page(viewport={"width": 375, "height": 812})
    mobile_carousel_page.goto(URL + "#/")
    mobile_carousel_page.wait_for_selector(".cat-strip .cat-card", timeout=10000)
    carousel_mobile = mobile_carousel_page.evaluate("""() => {
        const strip = document.querySelector('.cat-strip');
        const bounds = strip.getBoundingClientRect();
        const visible = [...strip.children].filter(card => {
            const cardBounds = card.getBoundingClientRect();
            return cardBounds.left >= bounds.left - 1 && cardBounds.right <= bounds.right + 1;
        }).length;
        return {visible, total: strip.children.length, clientWidth: strip.clientWidth, scrollWidth: strip.scrollWidth};
    }""")
    if carousel_mobile["visible"] != 2 or carousel_mobile["scrollWidth"] <= carousel_mobile["clientWidth"]:
        carousel_failures.append("Mobile should show two focus areas and allow horizontal swiping")
    mobile_carousel_page.click('[data-cat-scroll="1"]')
    mobile_carousel_page.wait_for_timeout(350)
    mobile_advanced = mobile_carousel_page.locator(".cat-strip").evaluate("(strip) => strip.scrollLeft > 0")
    if not desktop_advanced or not mobile_advanced:
        carousel_failures.append("Focus-area carousel arrows did not advance the slides")

    page.goto(URL + "#/search?q=qzvmpx123")
    page.wait_for_timeout(900)
    fallback = page.evaluate("""() => ({
        link: [...document.querySelectorAll('a')].find(a => a.textContent.includes('Search Google externally'))?.href || null,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    })""")

    search_failures = []
    page.goto(URL + "#/search?q=ai")
    page.wait_for_timeout(550)
    ai_titles = page.locator(".sres-title").all_text_contents()
    if any("drain-blockage mapping" in title.lower() for title in ai_titles):
        search_failures.append("AI search matched a word containing 'ai' as an unrelated substring")

    page.goto(URL + "#/search?q=solar%20system%20design&type=tech")
    page.wait_for_timeout(550)
    tech_section = page.locator("section.glass").filter(has=page.locator("h2", has_text="Technologies & Skills"))
    skill_titles = tech_section.locator(".sres-title").all_text_contents()
    skill_links = tech_section.locator(".sres-title a").evaluate_all("(links) => links.map(a => a.getAttribute('href'))")
    if not any("Solar system design" in title for title in skill_titles):
        search_failures.append("A skill from an existing problem record was not indexed")
    if not any("/problems/" in (href or "") or "/projects/" in (href or "") for href in skill_links):
        search_failures.append("A skill result did not link to a source detail page")
    innovator_section = page.locator("section.glass").filter(has=page.locator("h2", has_text="Innovators & Researchers"))
    if any("Demo Clean Energy Foundation" in title for title in innovator_section.locator(".sres-title").all_text_contents()):
        search_failures.append("An organization sponsor was incorrectly categorized as an innovator")

    page.goto(URL + "#/")
    page.wait_for_timeout(500)
    page.locator("#global-search").fill("nitrate")
    page.wait_for_timeout(350)
    autocomplete_items = page.locator(".smart-ac:not([hidden]) .smart-ac-item").count()
    if not autocomplete_items:
        search_failures.append("Global search did not show grouped autocomplete results")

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
print("CAROUSEL_DESKTOP", carousel_desktop, "advanced:", desktop_advanced)
print("CAROUSEL_MOBILE", carousel_mobile, "advanced:", mobile_advanced)
print("EXTERNAL_FALLBACK", fallback)
print("SEARCH_FAILURES", search_failures)
print("TABLET_OVERFLOW", tablet_overflow)
assert not search_failures, "; ".join(search_failures)
assert not carousel_failures, "; ".join(carousel_failures)
