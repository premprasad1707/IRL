from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / "download" / "IRL-Innovative-Research-Lab.html").as_uri()

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 800})
    errors = []
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))

    page.goto(URL + "#/login")
    page.wait_for_timeout(900)
    desktop = page.evaluate("""() => ({
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      email: !!document.querySelector('#f-email'),
      password: !!document.querySelector('#f-password'),
      toggle: !!document.querySelector('.password-toggle'),
      google: [...document.querySelectorAll('button')].some(b => b.textContent.includes('Continue with Google')),
      demo: !!document.querySelector('.demo-accounts')
    })""")
    google_before = page.evaluate("() => ({ users: S.count('users'), signedIn: !!IRL.auth.user() })")
    page.click("button:has-text('Continue with Google')")
    page.wait_for_selector("#modal-root #google-demo-submit", timeout=3000)
    page.fill("#modal-root #f-googleDemoEmail", "not-an-email")
    page.click("#google-demo-submit")
    page.wait_for_function("() => document.querySelector('#modal-root #f-googleDemoEmail-err')?.textContent")
    invalid_demo_email = page.locator("#modal-root #f-googleDemoEmail-err").inner_text()
    page.fill("#modal-root #f-googleDemoEmail", "offline..demo@example..org")
    page.click("#google-demo-submit")
    page.wait_for_function("() => document.querySelector('#modal-root #f-googleDemoEmail-err')?.textContent")
    malformed_demo_email = page.locator("#modal-root #f-googleDemoEmail-err").inner_text()
    after_invalid_demo = page.evaluate("() => ({ users: S.count('users'), signedIn: !!IRL.auth.user() })")
    page.fill("#modal-root #f-googleDemoEmail", "offline.demo@example.org")
    page.fill("#modal-root #f-googleDemoName", "Offline Demo")
    page.click("#google-demo-submit")
    page.wait_for_timeout(700)
    google_demo_state = page.evaluate("""() => {
      const user = IRL.auth.user();
      return {
        hash: location.hash,
        users: S.count('users'),
        signedIn: !!user,
        email: user?.email || '',
        verified: user?.verifiedEmail ?? null,
        demo: user?.demo ?? null,
        authProvider: user?.authProvider || '',
        verificationEmail: S.filter('emails', e => e.to === 'offline.demo@example.org' && e.templateKey === 'auth.verify').length > 0
      };
    }""")
    verify_notice = page.locator(".narrow .callout-info").inner_text()
    page.click("button:has-text('Open my messages')")
    page.wait_for_selector("#modal-root .list-row", timeout=3000)
    message_list = page.evaluate("""() => {
      const list = document.querySelector('#modal-root .list');
      return {
        title: document.querySelector('#modal-root [role="dialog"] h3')?.textContent || '',
        rows: list?.querySelectorAll('.list-row').length || 0,
        text: list?.textContent || '',
        escapedMarkup: list?.innerHTML.includes('&lt;div') || false,
        internalStatus: /\\b(outbox|demo|auth\\.verify)\\b/i.test(list?.textContent || '')
      };
    }""")
    page.locator("#modal-root [data-mail]").first.click()
    page.wait_for_selector("#modal-root .mail-preview", timeout=3000)
    message_content = page.locator("#modal-root .mail-preview").inner_text()
    verification_code = page.evaluate("() => S.filter('emails', e => e.to === 'offline.demo@example.org')[0]?.text.match(/\\b\\d{6}\\b/)?.[0] || ''")
    page.evaluate("async () => { if (IRL.auth.user()) await IRL.auth.logout(); }")
    page.goto(URL + "#/login")
    page.wait_for_timeout(600)
    page.click("button:has-text('Continue with Google')")
    page.wait_for_selector("#modal-root #google-demo-submit", timeout=3000)
    page.fill("#modal-root #f-googleDemoEmail", "admin@irl.demo")
    page.click("#google-demo-submit")
    page.wait_for_function("() => document.querySelector('#modal-root #f-googleDemoEmail-err')?.textContent")
    existing_demo_error = page.locator("#modal-root #f-googleDemoEmail-err").inner_text()
    after_existing_demo = page.evaluate("() => ({ users: S.count('users'), signedIn: !!IRL.auth.user() })")
    page.click("#modal-root button:has-text('Cancel')")
    before_type = page.evaluate("() => document.querySelector('#f-password')?.type")
    page.click(".password-toggle")
    after_type = page.evaluate("() => document.querySelector('#f-password')?.type")

    page.fill("#f-email", "admin")
    page.fill("#f-password", "wrong")
    page.click("#login-submit")
    page.wait_for_timeout(500)
    invalid = page.evaluate("() => document.querySelector('#f-password-err')?.textContent || ''")

    page.fill("#f-email", "admin")
    page.fill("#f-password", "Admin@123")
    page.click("#login-submit")
    page.wait_for_timeout(1700)
    username_login = page.evaluate("() => ({hash: location.hash, signedIn: !!IRL.auth.user()})")
    page.goto(URL + "#/settings")
    page.wait_for_timeout(700)
    settings_messages = page.locator("#view").inner_text()

    page.evaluate("() => IRL.auth.logout()")
    page.goto(URL + "#/forgot-password")
    page.wait_for_timeout(700)
    page.fill("#f-email", "admin@irl.demo")
    page.click("button:has-text('Send Reset Link')")
    page.wait_for_timeout(500)
    forgot = page.evaluate("() => ({message: [...document.querySelectorAll('body *')].some(e => e.textContent?.includes('If an account exists with this email address')), overflow: document.documentElement.scrollWidth-document.documentElement.clientWidth})")

    page.goto(URL + "#/reset-password?email=admin@irl.demo")
    page.wait_for_timeout(700)
    page.fill("#f-code", "000000")
    page.fill("#f-password", "NewPass123")
    page.fill("#f-confirmPassword", "Different123")
    page.click("button:has-text('Reset Password')")
    page.wait_for_timeout(500)
    mismatch = page.evaluate("() => document.querySelector('#f-confirmPassword-err')?.textContent || ''")

    code = page.evaluate("""() => {
      const mail = S.filter('emails', e => e.templateKey === 'auth.reset').sort((a,b)=>a.createdAt<b.createdAt?1:-1)[0];
      const match = mail && String(mail.text || '').match(/[0-9]{6}/);
      return match ? match[0] : '';
    }""")
    valid_reset = ""
    new_login = ""
    if code:
        page.fill("#f-code", code)
        page.fill("#f-password", "NewPass123")
        page.fill("#f-confirmPassword", "NewPass123")
        page.click("button:has-text('Reset Password')")
        page.wait_for_timeout(600)
        valid_reset = page.evaluate("() => [...document.querySelectorAll('body *')].some(e => e.textContent?.includes('Your password has been successfully updated'))")
        page.click("a:has-text('Back to Login')")
        page.wait_for_timeout(600)
        page.fill("#f-email", "admin@irl.demo")
        page.fill("#f-password", "NewPass123")
        page.click("#login-submit")
        page.wait_for_timeout(1500)
        new_login = page.evaluate("() => !!IRL.auth.user()")

    page.evaluate("async () => { if (IRL.auth.user()) await IRL.auth.logout(); }")
    page.set_viewport_size({"width": 375, "height": 812})
    page.goto(URL + "#/login")
    page.wait_for_timeout(700)
    mobile = page.evaluate("() => ({overflow: document.documentElement.scrollWidth-document.documentElement.clientWidth, card: !!document.querySelector('.auth-card'), toggle: !!document.querySelector('.password-toggle')})")
    browser.close()

print("DESKTOP", desktop)
print("GOOGLE_INVALID_EMAIL", invalid_demo_email, "state:", after_invalid_demo)
print("GOOGLE_MALFORMED_EMAIL", malformed_demo_email)
print("GOOGLE_OFFLINE_DEMO", google_demo_state)
print("MESSAGE_LIST", message_list, "verify notice:", verify_notice)
print("MESSAGE_CONTENT", message_content, "verification code shown:", bool(verification_code and verification_code in message_content))
print("GOOGLE_EXISTING_ACCOUNT", existing_demo_error, "state:", after_existing_demo)
print("PASSWORD_TOGGLE", before_type, after_type)
print("INVALID_LOGIN", invalid)
print("USERNAME_LOGIN", username_login)
print("SETTINGS_MESSAGES", settings_messages)
print("FORGOT", forgot)
print("RESET_MISMATCH", mismatch)
print("VALID_RESET", valid_reset)
print("NEW_PASSWORD_LOGIN", new_login)
print("MOBILE", mobile)
print("CONSOLE_ERRORS", len(errors))
assert "valid email address" in invalid_demo_email
assert "valid email address" in malformed_demo_email
assert after_invalid_demo == google_before
assert google_demo_state["hash"].startswith("#/verify")
assert google_demo_state["email"] == "offline.demo@example.org"
assert google_demo_state["verified"] is False
assert google_demo_state["demo"] is True
assert google_demo_state["authProvider"] == "google-demo"
assert google_demo_state["verificationEmail"]
assert "outbox" not in verify_notice.lower()
assert "preview mode" not in verify_notice.lower()
assert "not connected" not in verify_notice.lower()
assert message_list["title"] == "Your messages"
assert message_list["rows"] == 1
assert not message_list["escapedMarkup"]
assert not message_list["internalStatus"]
assert "outbox" not in message_content.lower()
assert "auth.verify" not in message_content
assert verification_code and verification_code in message_content
assert "already has an IRL account" in existing_demo_error
assert after_existing_demo == {"users": google_demo_state["users"], "signedIn": False}
assert "preview mode" not in settings_messages.lower()
assert "outbox" not in settings_messages.lower()
assert "auth.verify" not in settings_messages
assert "Email previews" not in settings_messages
