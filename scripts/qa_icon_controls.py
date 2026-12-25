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


def login(page):
    page.goto(URL + "#/login")
    page.wait_for_selector("#f-email", timeout=15000)
    page.fill("#f-email", "admin@irl.demo")
    page.fill("#f-password", "Admin@123")
    page.locator("#login-submit").click()
    page.wait_for_function("() => !!IRL.auth.user()", timeout=15000)


with sync_playwright() as p:
    browser = p.chromium.launch()
    context = browser.new_context(accept_downloads=False)
    page = context.new_page()
    errors = []
    current_action = ["startup"]
    page.on("pageerror", lambda e: errors.append((current_action[0], str(e))))
    page.on("console", lambda m: errors.append((current_action[0], m.text)) if m.type == "error" else None)
    login(page)

    route_count = 0
    discovered_icons = 0
    icon_buttons = 0
    clicked = 0
    icon_links = 0
    links_clicked = 0
    disabled = 0
    click_failures = []
    route_render_failures = []

    for route in ROUTES:
        page.goto(URL + "#" + route)
        page.wait_for_timeout(240)
        state = page.evaluate("""() => ({
          icons: document.querySelectorAll('svg').length,
          buttonCount: document.querySelectorAll('button:has(svg)').length,
          buttons: [...document.querySelectorAll('button:has(svg)')].map(b => ({
            label: (b.getAttribute('aria-label') || b.title || b.innerText || b.textContent || 'unlabelled').trim().replace(/\\s+/g, ' ').slice(0, 100),
            disabled: b.disabled
          })),
          iconLinks: [...document.querySelectorAll('a[href^="#"]:has(svg)')].filter(a => a.target !== '_blank').map(a => ({
            label: (a.getAttribute('aria-label') || a.title || a.innerText || a.textContent || a.href).trim().replace(/\\s+/g, ' ').slice(0, 100),
            href: a.getAttribute('href')
          })),
          error: !!document.querySelector('.callout-danger')
        })""")
        route_count += 1
        discovered_icons += state["icons"]
        if state["error"]:
            route_render_failures.append(route)
        icon_buttons += len(state["buttons"])

        for index, info in enumerate(state["buttons"]):
            if info["disabled"]:
                disabled += 1
                continue
            try:
                current_action[0] = route + " :: " + info["label"]
                await_route = page.evaluate("""async route => {
                  location.hash = '#' + route;
                  await IRL.router.render();
                }""", route)
                page.wait_for_timeout(35)
                button = page.locator("button:has(svg)").nth(index)
                if button.count() == 0 or not button.is_visible() or not button.is_enabled():
                    continue
                button.scroll_into_view_if_needed(timeout=2000)
                button.click(timeout=2000)
                clicked += 1
                page.wait_for_timeout(60)
                if page.locator(".callout-danger").count():
                    click_failures.append((route, info["label"], "error state rendered"))
            except Exception as exc:
                click_failures.append((route, info["label"], str(exc).splitlines()[0][:180]))

        icon_links += len(state["iconLinks"])
        for index, info in enumerate(state["iconLinks"]):
            try:
                current_action[0] = route + " :: link " + info["label"] + " -> " + info["href"]
                page.evaluate("""async route => {
                  location.hash = '#' + route;
                  await IRL.router.render();
                }""", route)
                page.wait_for_timeout(35)
                link = page.locator('a[href^="#"]:has(svg)').nth(index)
                if link.count() == 0 or not link.is_visible():
                    continue
                link.scroll_into_view_if_needed(timeout=2000)
                link.click(timeout=2000)
                links_clicked += 1
                page.wait_for_timeout(60)
                if page.locator(".callout-danger").count():
                    click_failures.append((route, info["label"], "error state rendered"))
            except Exception as exc:
                click_failures.append((route, info["label"], str(exc).splitlines()[0][:180]))

    browser.close()

print("ROUTES_SCANNED", route_count)
print("SVG_ICON_OCCURRENCES", discovered_icons)
print("ICON_BUTTON_OCCURRENCES", icon_buttons)
print("ICON_BUTTONS_CLICKED", clicked)
print("DISABLED_ICON_BUTTONS", disabled)
print("INTERNAL_ICON_LINK_OCCURRENCES", icon_links)
print("INTERNAL_ICON_LINKS_CLICKED", links_clicked)
print("CLICK_FAILURES", len(click_failures))
for item in click_failures[:30]:
    print("CLICK_FAIL", item)
print("ROUTE_RENDER_FAILURES", route_render_failures)
print("BROWSER_ERRORS", len(errors))
for route, error in errors[:30]:
    print("BROWSER_ERROR", route, error[:240])
