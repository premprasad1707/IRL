from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / "download" / "IRL-Innovative-Research-Lab.html").as_uri()
ACCOUNTS = [
    ("admin", "Admin@123", "USR-2026-0001", "admin"),
    ("moderator", "Demo@123", "USR-2026-0002", "moderator"),
    ("support", "Demo@123", "USR-2026-0003", "support"),
    ("innovator", "Demo@123", "USR-2026-0004", "innovator"),
    ("sunita", "Demo@123", "USR-2026-0005", "innovator"),
    ("researcher", "Demo@123", "USR-2026-0006", "org_manager"),
    ("mentor", "Demo@123", "USR-2026-0007", "mentor"),
    ("sponsor", "Demo@123", "USR-2026-0008", "sponsor"),
    ("org", "Demo@123", "USR-2026-0009", "org_manager"),
]

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    failures = []
    for username, password, account_id, role in ACCOUNTS:
        page.goto(URL + "#/login")
        page.wait_for_selector("#f-email", timeout=15000)
        page.fill("#f-email", username)
        page.fill("#f-password", password)
        page.locator("#login-submit").click()
        try:
            page.wait_for_function(
                "args => !!IRL.auth.user() && IRL.auth.user().id === args[0] && IRL.auth.user().roles.includes(args[1])",
                arg=[account_id, role],
                timeout=15000,
            )
            print("PASS", account_id, username, role)
        except Exception as exc:
            failures.append((account_id, username, str(exc).splitlines()[0]))
            print("FAIL", account_id, username, str(exc).splitlines()[0])
        page.evaluate("async () => { if (IRL.auth.user()) await IRL.auth.logout(); }")
    browser.close()

print("ACCOUNTS_TESTED", len(ACCOUNTS))
print("FAILURES", len(failures))
