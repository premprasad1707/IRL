# Debug login + mobile overflow on /news
# Usage: python3 -I scripts/debug_login.py
from playwright.sync_api import sync_playwright

URL = 'file:///home/z/my-project/download/IRL-Innovative-Research-Lab.html'
with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={'width': 1280, 'height': 800})
    errs = []
    page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.goto(URL + '#/login')
    page.wait_for_timeout(1200)
    print('email input count:', page.locator('#f-email').count(), 'pw:', page.locator('#f-password').count())
    print('buttons:', page.evaluate("() => [...document.querySelectorAll('.auth-form button, .auth-form .btn')].map(b => b.textContent.trim()).slice(0, 6)"))
    print('form html:', page.evaluate("() => (document.querySelector('.auth-form form') || {}).outerHTML?.slice(0, 300)"))
    page.fill('#f-email', 'admin@irl.demo')
    page.fill('#f-password', 'Admin@123')
    page.click('button:has-text("Sign in")')
    page.wait_for_timeout(1500)
    info = page.evaluate("() => ({ hash: location.hash, h1: (document.querySelector('h1') || {}).textContent || '', user: window.IRL && IRL.auth && IRL.auth.user() ? IRL.auth.user().email : null })")
    print('after submit:', info)
    print('errors:', errs[:4])
    # mobile overflow on /news
    page.set_viewport_size({'width': 375, 'height': 812})
    page.goto(URL + '#/news')
    page.wait_for_timeout(1500)
    wide = page.evaluate('''() => {
      const doc = document.documentElement;
      const infl = [];
      document.querySelectorAll('.stack > *').forEach((el) => { if (el.scrollWidth > 600) infl.push(el.tagName + '.' + String(el.className).slice(0, 30) + ' sw=' + el.scrollWidth + ' kids=' + el.children.length); });
      let worst = null;
      document.querySelectorAll('*').forEach((el) => {
        const r = el.getBoundingClientRect();
        const right = r.right + window.scrollX;
        if (!worst || right > worst.right) worst = { right: Math.round(right), el: el.tagName + '.' + String(el.className).slice(0, 50), w: Math.round(r.width) };
      });
      return { overflow: doc.scrollWidth - doc.clientWidth, worst, infl: infl.slice(0, 8) };
    }''')
    print('news mobile:', wide)
    b.close()
