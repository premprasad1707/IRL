/* ===================== IRL PAGES (1): public landing + authentication ===================== */
(() => {
  const h = U.h, raw = U.raw, esc = U.esc, ic = PG.ic, ics = PG.ics;
  IRL.pages = IRL.pages || {};
  const TAGLINE = ['Discover problems.', 'Build innovations.', 'Connect with organizations.', 'Transform the future.'];
  const GUEST = (user) => !user;

  /* ---------- local email outbox (no mail server in this build) ---------- */
  const outbox = (email) => {
    const rows = S.filter('emails', (e) => (e.to || '').toLowerCase() === String(email).toLowerCase()).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    const list = rows.length ? h`<div class="list">${rows.slice(0, 6).map((e) => raw(h`<div class="list-row">${ic('mail', 18)}<div class="list-row-main"><b>${e.subject}</b><span class="small muted">${U.fmtDateTime(e.createdAt)} · ${e.status}${e.demo ? ' · demo' : ''}</span></div><button type="button" class="btn btn-sm" data-mail="${e.id}">Open</button></div>`)).join('')}</div>` : raw(UI.empty('mail', 'No mail yet', 'Messages sent to this address appear here once they are queued.'));
    const m = UI.modal({ title: 'Email preview', wide: true, body: h`<div class="callout callout-info">${ic('info', 16)}<div><b>Preview mode.</b> Email delivery is not connected in this demo, so messages are saved here for review.</div></div>${list}`, actions: UI.btn({ label: 'Close', variant: 'soft', onClick: UI.closeModal }) });
    m.body.querySelectorAll('[data-mail]').forEach((b) => b.addEventListener('click', () => { const row = S.get('emails', b.dataset.mail); if (row) PG.showEmail(row, row.subject); }));
  };
  PG.outbox = outbox;

  /* ---------- authentication shell: brand pane with the current wallpaper + card ---------- */
  const authShell = ({ title, sub, form, foot, bullets, minimal = false, wide = false }) => {
    const t = T.current();
    const brand = minimal ? '' : h`<aside class="auth-brand"><div class="auth-bg" style="position:absolute;inset:0"></div><div class="auth-brand-inner"><a class="brand" href="#/">${IRL.logo(44)}<span><span class="s-name">IRL</span><span class="s-sub">Innovative Research Lab</span></span></a><h2>${TAGLINE[0]}<br>${TAGLINE[1]}</h2><p>An independent platform where students, innovators, researchers and organizations turn real-world problems into tested innovations.</p><ul class="check-list">${raw((bullets || []).map((b) => h`<li>${ic('check', 14)}<span>${b}</span></li>`).join(''))}</ul></div></aside>`;
    const wrap = U.el`<div class="auth-wrap${minimal ? ' auth-minimal' : ''}${wide ? ' auth-wide' : ''}">${raw(brand)}<main class="auth-panel"><div class="auth-card"><a class="auth-logo" href="#/" aria-label="IRL home">${IRL.logo(40)}<div><b>IRL</b><span>Innovative Research Lab</span></div></a><h1>${title}</h1><p class="t2">${sub}</p><div class="auth-form"></div>${foot ? raw(h`<div class="auth-links">${raw(foot)}</div>`) : ''}</div><p class="auth-legal small muted"><a href="#/terms">Terms</a> · <a href="#/privacy">Privacy</a></p></main></div>`;
    wrap.querySelector('.auth-form').appendChild(form);
    const bg = wrap.querySelector('.auth-bg');
    if (bg) { const ctl = T.attach(bg, { particles: true, hero: true }); ctl.set(t.id); }
    return wrap;
  };
  const redirectIfSignedIn = (user) => { if (user) { R.go('/', {}, { replace: true }); return true; } return false; };
  const termsLabel = raw('I accept the <a href="#/terms" target="_blank">Terms and Conditions</a> and the <a href="#/privacy" target="_blank">Privacy Policy</a>');
  const openGoogleDemo = (next = '/') => {
    const F = UI.form([
      { name: 'googleDemoEmail', label: 'Email address (format checked only)', type: 'email', required: true, placeholder: 'you@example.com', autocomplete: 'email' },
      { name: 'googleDemoName', label: 'Full name (optional)', placeholder: 'Used for your local demo profile' },
      { name: 'googleDemoCategory', label: 'Account category', type: 'select', options: A.USER_CATEGORIES.map((c) => ({ value: c, label: c })), value: 'Innovator', span: true },
    ], { cols: 2 });
    const body = PG.node(h`<div class="stack">
      <div class="callout callout-warn">${ic('alert-triangle', 16)}<div><b>Offline demo only.</b> This does not contact Google or confirm that this address has a Google account. It checks email format only. An unused address creates a local demo account with email verification pending; an existing IRL account must use its password.</div></div>
      <div class="form-host"></div>
    </div>`);
    body.querySelector('.form-host').replaceWith(F.el);
    const submitAct = UI.act(() => F.submit());
    const m = UI.modal({
      title: 'Continue with Google (demo)',
      wide: true,
      body,
      actions: UI.btn({ label: 'Cancel', variant: 'ghost', onClick: () => m.close() }).__raw + UI.btn({ label: 'Create local demo account', icon: 'chrome', attrs: `data-act="${submitAct}" id="google-demo-submit"` }).__raw,
    });
    F.onSubmit(async (v) => {
      const btn = document.getElementById('google-demo-submit');
      if (btn) btn.disabled = true;
      try {
        const r = await A.loginWithGoogleDemo({ email: v.googleDemoEmail, name: v.googleDemoName, category: v.googleDemoCategory });
        if (!r.ok) { F.setError('googleDemoEmail', r.error); return; }
        UI.closeAllModals();
        IRL.layout.refreshChrome();
        IRL.toast.ok('Local demo account created. Verify the email using the local outbox.');
        R.go('/verify', { next: next || '/' });
      } finally {
        if (btn && btn.isConnected) btn.disabled = false;
      }
    });
  };

  /* ================= landing ================= */
  R.add({ path: '/', access: 'public', layout: (user) => (user ? 'app' : 'public'), title: 'Innovative Research Lab', skeleton: 4,
    render: async (ctx) => {
      if (ctx.user) return IRL.pages.dashboard(ctx);
      const cats = T.categories();
      const stats = [['Real-world problems', S.count('problems', PG.isPublicProblem)], ['Innovation projects', S.count('projects', PG.isPublicProject)], ['Focus areas', cats.length], ['Organizations listed', S.count('organizations', (o) => !o.deletedAt)]];
      const slides = ['default', 'water', 'energy', 'agriculture', 'wildlife', 'healthcare', 'smart-cities', 'environment'];
      const hero = U.el`<section class="cat-hero landing-hero" data-cat="default">
        <div class="hero-host" style="position:absolute;inset:0"></div>
        <div class="cat-hero-inner">
          <span class="cat-chip">${ic('flask-conical', 14)}<span id="slide-name">IRL – Innovative Research Lab</span></span>
          <h1>Discover Problems. Build Innovations. Connect with Organizations. Transform the Future.</h1>
          <p>An independent platform for India's students, innovators, researchers, government departments and sponsors: document a real problem, build and test a solution, meet the organizations that can take it further, and track the impact.</p>
          <div class="row">${UI.btn({ label: 'Sign up for free', icon: 'user-plus', size: 'lg', href: '/signup' })}${UI.btn({ label: 'Explore innovations', icon: 'compass', size: 'lg', variant: 'glass', href: '/explore' })}</div>
          <div class="hero-stats">${raw(stats.map((s) => h`<div><b>${U.num(s[1])}</b><span>${s[0]}</span></div>`).join(''))}</div>
          <div class="hero-dots" role="tablist" aria-label="Background categories">${raw(slides.map((id, i) => h`<button type="button" role="tab" class="${i === 0 ? 'on' : ''}" data-slide="${i}" aria-selected="${i === 0}"${i === 0 ? raw(' aria-current="true"') : ''} aria-label="${T.get(id).name}" title="${T.get(id).name}"></button>`).join(''))}</div>
        </div></section>`;
      const ctl = T.attach(hero.querySelector('.hero-host'), { particles: true, hero: true }); ctl.set('default');
      let i = 0, paused = false;
      const dots = [...hero.querySelectorAll('[data-slide]')];
      const show = (n) => { i = (n + slides.length) % slides.length; const t = T.get(slides[i]); ctl.set(t.id); hero.dataset.cat = t.id; hero.querySelector('#slide-name').textContent = t.name; dots.forEach((d, k) => { d.classList.toggle('on', k === i); d.setAttribute('aria-selected', String(k === i)); if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); }); };
      dots.forEach((d) => d.addEventListener('click', () => show(Number(d.dataset.slide))));
      hero.addEventListener('pointerenter', () => { paused = true; }); hero.addEventListener('pointerleave', () => { paused = false; });
      if (!T.reducedMotion()) PG.every(() => { if (!paused && !document.hidden) show(i + 1); }, 6500);
      const strip = document.createElement('div'); strip.className = 'cat-strip';
      cats.forEach((c) => strip.appendChild(T.card(c.id, { count: S.count('problems', (p) => PG.isPublicProblem(p) && p.category === c.id) })));
      const featured = PG.publicProjects().slice(0, 3).map((p) => PG.projectCard(p, null, { showSave: false }));
      const stories = S.filter('posts', (p) => !p.deletedAt && p.status === 'Published' && ['story', 'research', 'update', 'news'].includes(p.type)).slice(0, 3);
      const who = ['Students', 'Innovators', 'Researchers', 'Scientists', 'Engineers', 'Government departments', 'Private organizations', 'Research institutions', 'Universities', 'NGOs', 'Mentors', 'Investors', 'Sponsors'];
      const steps = [['circle-alert', 'Report a real problem', 'Give the location, severity, existing solutions and their limitations. Moderators verify it before it is published.'], ['lightbulb', 'Build the innovation', 'Describe the solution, technology and prototype, upload test evidence and let the AI assistant review it.'], ['handshake', 'Connect with organizations', 'Book an appointment with a matched department, company or university and present the project.'], ['hand-coins', 'Get sponsored and implement', 'Apply for grants and sponsorship, track milestones and disbursements, and report the impact.']];
      const pub = S.filter('organizations', (o) => !o.deletedAt).slice(0, 6);
      const root = PG.page(h`<div class="landing"><div data-hero-slot></div>
        <section class="landing-section" style="padding-bottom:0"><div class="landing-inner" data-landing-search></div></section>
        <section class="landing-section"><div class="section-head"><div><h2>Choose a focus area — the whole workspace changes with it</h2><div class="small muted">Each category has its own wallpaper, accent colour and particles. Pick one and the theme follows you across every page; switch any time from the top bar without reloading. Swipe or use the arrows to browse more.</div></div><div class="cat-strip-controls" aria-label="Focus area carousel controls"><button type="button" class="icon-btn" data-cat-scroll="-1" aria-label="Previous focus areas">${ic('chevron-left', 18)}</button><button type="button" class="icon-btn" data-cat-scroll="1" aria-label="Next focus areas">${ic('chevron-right', 18)}</button></div></div><div class="cat-strip" data-strip aria-label="Focus areas"></div></section>
        <section class="landing-section"><div class="landing-grid"><div><span class="pill pill-accent">Our mission</span><h2>Practical ideas, tested and implemented</h2><p>IRL exists to move useful ideas out of notebooks and into villages, wards, farms, clinics and classrooms. Members identify a concrete problem, build a documented solution and connect with the government bodies, companies, universities and sponsors who can help it scale.</p><p>Every project keeps its evidence with it: test results, documents, reviews, versions and measured impact, so an organization can judge it on facts rather than a pitch.</p><p class="small muted">IRL is an independent platform, not an official government portal. Listings of public bodies use public information only and do not mean that they participate in IRL.</p></div><div class="cards cards-2">${raw(steps.map((s, k) => h`<div class="card-simple"><span class="card-num">${k + 1}</span>${ic(s[0], 22)}<h3>${s[1]}</h3><p>${s[2]}</p></div>`).join(''))}</div></div></section>
        <section class="landing-section"><div class="section-head"><div><h2>Featured innovations</h2><div class="small muted">Published projects from the Innovation Hub</div></div>${raw(UI.btn({ label: 'See all', href: '/explore', variant: 'ghost', size: 'sm', icon: 'arrow-right' }))}</div><div class="cards cards-3">${raw(featured.join(''))}</div></section>
        <section class="landing-section"><div class="section-head"><div><h2>Who IRL is for</h2></div></div><div class="who-grid">${raw(who.map((w) => h`<span class="chip-static">${w}</span>`).join(''))}</div></section>
        <section class="landing-section"><div class="landing-grid"><div><h2>Stories from the field</h2><div class="list">${raw(stories.map((p) => h`<a class="list-row" href="${R.href('/news/' + p.id)}">${ic('newspaper', 18)}<div class="list-row-main"><b>${p.title}</b><span class="small muted">${PG.catName(p.category)} · ${U.fmtDate(p.publishedAt || p.createdAt)}</span></div>${ic('arrow-right', 16)}</a>`).join(''))}</div></div><div><h2>Organizations in the directory</h2><div class="list">${raw(pub.map((o) => h`<a class="list-row" href="${R.href('/organizations/' + o.id)}">${ic(o.verified ? 'badge-check' : 'building', 18)}<div class="list-row-main"><b>${o.name}</b><span class="small muted">${o.type}${o.verified ? ' · verified profile' : ''}</span></div>${ic('arrow-right', 16)}</a>`).join(''))}</div><p class="small muted">Public bodies are listed from public information and are not IRL partners unless they say so here.</p></div></div></section>
        <section class="cta-band"><h2>Start with a problem you know first-hand</h2><p>Create a free account, pick your category and add the first real-world problem from your district.</p><div class="row">${UI.btn({ label: 'Create your account', icon: 'user-plus', size: 'lg', href: '/signup', variant: 'white' })}${UI.btn({ label: 'Sign in', variant: 'glass', size: 'lg', href: '/login' })}</div></section>
        <footer class="landing-footer"><div><b>IRL – Innovative Research Lab</b><p class="small muted">An independent innovation platform. Not an official government portal.</p></div><nav><a href="#/terms">Terms</a><a href="#/privacy">Privacy</a><a href="#/help">Help</a><a href="#/organizations">Organizations</a><a href="#/news">News</a></nav></footer>
      </div>`, 'landing-wrap');
      PG.lazy(root); root.querySelector('[data-hero-slot]').replaceWith(hero); root.querySelector('[data-landing-search]').appendChild(PG.smartSearchBar({ id: 'landing-smart-search', large: true, placeholder: 'Search problems, projects, research, technologies, organizations, funding…' })); root.querySelector('[data-strip]').replaceWith(strip);
      root.querySelectorAll('[data-cat-scroll]').forEach((button) => button.addEventListener('click', () => {
        strip.scrollBy({ left: Number(button.dataset.catScroll) * strip.clientWidth * .85, behavior: T.reducedMotion() ? 'auto' : 'smooth' });
      }));
      return root;
    } });

  /* ================= login ================= */
  R.add({ path: '/login', access: 'public', layout: 'public', title: 'Log in', skeleton: 2, render: async ({ query, user }) => {
    if (redirectIfSignedIn(user)) return '';
    const next = U.safePath(query.next, '/');
    const F = UI.form([
      { name: 'email', label: 'Email or username', type: 'text', required: true, placeholder: 'you@example.com or username', autocomplete: 'username' },
      { name: 'password', label: 'Password', type: 'password', required: true, strong: false, autocomplete: 'current-password', placeholder: 'Your password', span: false },
      { name: 'remember', type: 'checkbox', label: 'Keep me signed in on this device' },
    ], { values: { email: query.email || '', remember: false }, cols: 1 });
    const submitAct = UI.act(() => F.submit());
    const actions = h`<div class="auth-actions">${UI.btn({ label: 'Sign in', icon: 'log-in', type: 'button', attrs: `data-act="${submitAct}" id="login-submit"` })}${UI.btn({ label: 'Continue with Google', icon: 'chrome', variant: 'soft', type: 'button', onClick: () => openGoogleDemo(next) })}</div>`;
    F.onSubmit(async (v) => {
      const submit = document.getElementById('login-submit');
      if (submit) { submit.disabled = true; submit.setAttribute('aria-busy', 'true'); submit.textContent = 'Signing in…'; }
      try {
        await U.sleep(180);
        const r = await A.login(v.email, v.password, v.remember);
        if (!r.ok) { F.setError('password', r.error); return; }
        IRL.layout.refreshChrome(); IRL.toast.ok(`Welcome back, ${r.user.name.split(' ')[0]}`);
        R.go(r.unverified ? '/verify' : (next || '/'));
      } finally {
        if (submit && submit.isConnected) { submit.disabled = false; submit.removeAttribute('aria-busy'); submit.innerHTML = ic('log-in', 18).__raw + '<span>Sign in</span>'; }
      }
    });
    const wrap = authShell({ title: 'Welcome back', sub: 'Sign in to your IRL workspace.', form: F.el,
      foot: h`<a href="#/forgot-password">Forgot password?</a><span class="auth-foot-separator">·</span><a href="#/signup">Create an account</a>`, minimal: true });
    wrap.querySelector('.auth-form').appendChild(PG.node(actions));
    const password = F.input('password');
    const passwordField = password.closest('.field');
    const toggle = U.el`<button type="button" class="password-toggle" aria-label="Show password" aria-pressed="false">${ic('eye', 18)}</button>`;
    passwordField.classList.add('password-field');
    password.parentElement.appendChild(toggle);
    toggle.addEventListener('click', () => { const visible = password.type === 'text'; password.type = visible ? 'password' : 'text'; toggle.setAttribute('aria-label', visible ? 'Show password' : 'Hide password'); toggle.setAttribute('aria-pressed', visible ? 'false' : 'true'); toggle.innerHTML = ic(visible ? 'eye' : 'eye-off', 18).__raw; password.focus(); });
    return wrap;
  } });

  /* ================= sign up ================= */
  R.add({ path: '/signup', access: 'public', layout: 'public', title: 'Sign up', skeleton: 2, render: async ({ user }) => {
    if (redirectIfSignedIn(user)) return '';
    const COUNTRIES = ['India', 'Bangladesh', 'Nepal', 'Sri Lanka', 'Bhutan', 'Maldives', 'Other'];
    const catField = { name: 'category', label: 'User category', type: 'select', required: true, options: A.USER_CATEGORIES.map((c) => ({ value: c, label: `${c} — signs in as ${A.ROLE_LABELS[A.ROLE_BY_CATEGORY[c]] || 'innovator'}` })) };
    const F = UI.form([
      { name: 'name', label: 'Full name', required: true, placeholder: 'As on your ID or registration', autocomplete: 'name', minLength: 2 },
      { name: 'email', label: 'Email', type: 'email', required: true, placeholder: 'you@example.com', autocomplete: 'email' },
      { name: 'phone', label: 'Phone number', type: 'tel', required: true, placeholder: '10-digit mobile number', autocomplete: 'tel', loose: false },
      { name: 'password', label: 'Password', type: 'password', required: true, placeholder: '8+ characters, upper and lower case, a number', autocomplete: 'new-password', hint: 'Stored securely in this browser and never sent anywhere.' },
      { name: 'confirmPassword', label: 'Confirm password', type: 'password', required: true, strong: false, match: 'password', matchMsg: 'Passwords do not match.', autocomplete: 'new-password' },
      catField,
      { name: 'institution', label: 'Institution or organization', placeholder: 'College, lab, company, department or “Independent”', full: false, validate: (v, st) => (A.ORG_CATEGORIES.includes(st.category) && !String(v || '').trim() ? 'Enter the organization name — it becomes your organization profile on IRL.' : '') },
      { name: 'country', label: 'Country', type: 'select', required: true, options: COUNTRIES, value: 'India' },
      { name: 'state', label: 'State / union territory', type: 'select', required: true, options: PG.stateOptions(), placeholder: 'Choose…', when: (st) => st.country === 'India' },
      { name: 'stateOther', label: 'State / province', required: true, placeholder: 'State or province', when: (st) => st.country !== 'India' },
      { name: 'city', label: 'City / town / village', required: true, placeholder: 'e.g. Satara' },
      { name: 'interests', label: 'Areas of interest', type: 'multiselect', options: PG.catOptions(), vertical: true, collapsible: true, span: true, placeholder: 'Choose areas of interest', hint: 'Pick the problem areas you work on. Your first choice becomes your starting category.' },
      { name: 'skills', label: 'Skills', type: 'tags', suggestions: ['Sensors', 'Embedded systems', 'Data analysis', 'GIS mapping', 'Solar design', 'Writing', 'Field surveys', 'Community outreach', 'Project management', 'Fundraising', 'Agriculture', 'Mechanical design'], placeholder: 'Type a skill and press Enter', maxTags: 12 },
      { name: 'acceptTerms', type: 'checkbox', required: true, requiredMsg: 'You must accept the terms and privacy policy to create an account.', labelHtml: termsLabel },
    ], { cols: 2 });
    const submitAct = UI.act(() => F.submit());
    F.onSubmit(async (v) => {
      const first = (v.interests || [])[0]; if (first) T.set(first);
      const r = await A.register({ ...v, state: v.state || v.stateOther });
      if (!r.ok) { Object.entries(r.errors).forEach(([k, msg]) => F.setError(k, msg)); IRL.toast.err('Please correct the highlighted fields.'); return; }
      IRL.layout.refreshChrome(); IRL.toast.ok('Account created — verify your email to continue.');
      R.go('/verify', { next: '/' });
    });
    const actions = h`<div class="form-actions">${UI.btn({ label: 'Create account', icon: 'user-plus', type: 'button', attrs: `data-act="${submitAct}"` })}${UI.btn({ label: 'Continue with Google', icon: 'chrome', variant: 'soft', type: 'button', onClick: () => openGoogleDemo('/') })}</div>`;
    const wrap = authShell({ title: 'Sign up for free', sub: 'Join as a student, innovator, researcher, organization, mentor or sponsor.', form: F.el, foot: h`<span>Already have an account?</span><a href="#/login">Log in</a>`, bullets: ['Eleven user categories with role-based dashboards', 'Email verification and secure password hashing', 'Private documents stay private to you and your team'], wide: true });
    wrap.querySelector('.auth-form').appendChild(PG.node(actions));
    return wrap;
  } });

  /* ================= email verification ================= */
  R.add({ path: '/verify', access: 'user', layout: (user) => (user ? 'app' : 'public'), title: 'Verify your email', skeleton: 1, render: async ({ user, query }) => {
    if (!user) return PG.page(h`<div class="narrow">${raw(UI.empty('mail', 'Sign in first', 'Email verification is done after you log in.', UI.btn({ label: 'Go to login', href: '/login' })))}</div>`);
    const next = U.safePath(query.next, '/');
    const F = UI.form([
      { name: 'email', label: 'Email', type: 'static', display: () => user.email },
      { name: 'code', label: '6-digit verification code', required: true, placeholder: 'e.g. 428 917', minLength: 6, maxLength: 6, inputmode: 'numeric', autocomplete: 'one-time-code', hint: 'Your verification message is available in the Email preview.' },
    ], { cols: 1 });
    const send = async () => { await A.resendCode(user.email); outbox(user.email); IRL.toast.ok('A new code was placed in your outbox'); };
    F.onSubmit(async (v) => { const r = await A.verifyEmail(user.email, String(v.code).replace(/\s/g, '')); if (!r.ok) { F.setError('code', r.error); return; } IRL.toast.ok('Email verified'); R.go(next); });
    const actions = h`<div class="form-actions">${UI.btn({ label: 'Verify email', icon: 'check', onClick: () => F.submit() })}${UI.btn({ label: 'Resend code', variant: 'ghost', onClick: send })}${UI.btn({ label: 'Open my outbox', variant: 'soft', icon: 'mail', onClick: () => outbox(user.email) })}</div>`;
    const root = PG.page(h`<div class="narrow"><div class="glass card"><h1>Verify your email address</h1><p class="t2">Hi ${user.name.split(' ')[0]} — enter the six-digit code sent to <b>${user.email}</b>.</p><div class="callout callout-info">${ic('info', 16)}<div>Email delivery is in demo mode. Use <b>Open my outbox</b> to preview and read the verification code.</div></div><div class="form-host"></div>${raw(actions)}<div class="row small muted"><span>Signed in as</span>${UI.statusPill(user.verifiedEmail ? 'Verified' : 'Pending', user.verifiedEmail ? 'Email verified' : 'Email not verified')}</div></div></div>`);
    root.querySelector('.form-host').replaceWith(F.el);
    return root;
  } });

  /* ================= forgot password / reset ================= */
  R.add({ path: '/forgot-password', access: 'public', layout: 'public', title: 'Forgot password', skeleton: 2, render: async ({ user, query }) => {
    if (redirectIfSignedIn(user)) return '';
    const F = UI.form([{ name: 'email', label: 'Email', type: 'email', required: true, placeholder: 'you@example.com', autocomplete: 'email' }], { values: { email: query.email || '' }, cols: 1 });
    const act = UI.act(() => F.submit());
    F.onSubmit(async (v) => {
      await A.forgotPassword(v.email);
      const success = U.el`<div class="auth-success" role="status">${ic('mail-check', 28)}<h2>Check your email</h2><p>If an account exists with this email address, a password reset link has been sent. Please check your inbox.</p><a class="btn" href="#/reset-password?email=${encodeURIComponent(v.email)}">Enter reset code</a><a class="auth-back" href="#/login">Back to Login</a></div>`;
      wrap.querySelector('.auth-card').innerHTML = '';
      wrap.querySelector('.auth-card').appendChild(success);
    });
    const wrap = authShell({ title: 'Forgot password', sub: 'Enter your account email to continue.', form: F.el, foot: h`<a href="#/login">Back to Login</a>`, minimal: true });
    wrap.querySelector('.auth-form').appendChild(PG.node(h`<div class="auth-actions">${UI.btn({ label: 'Send Reset Link', icon: 'send', attrs: `data-act="${act}"` })}</div>`));
    return wrap;
  } });

  R.add({ path: '/reset-password', access: 'public', layout: 'public', title: 'Reset password', skeleton: 2, render: async ({ user, query }) => {
    if (redirectIfSignedIn(user)) return '';
    const email = String(query.email || '');
    const F = UI.form([
      { name: 'email', label: 'Email', type: 'email', required: true, autocomplete: 'email' },
      { name: 'code', label: '6-digit reset code', required: true, minLength: 6, maxLength: 6, inputmode: 'numeric', autocomplete: 'one-time-code' },
      { name: 'password', label: 'New password', type: 'password', required: true, autocomplete: 'new-password', placeholder: '8+ characters, upper and lower case, a number' },
      { name: 'confirmPassword', label: 'Confirm new password', type: 'password', required: true, strong: false, match: 'password', matchMsg: 'Passwords do not match.' },
    ], { values: { email }, cols: 1 });
    const act = UI.act(() => F.submit());
    F.onSubmit(async (v) => {
      const r = await A.resetPassword(v.email, String(v.code).replace(/\s/g, ''), v.password);
      if (!r.ok) { F.setError('code', r.error); return; }
      const success = U.el`<div class="auth-success" role="status">${ic('circle-check', 28)}<h2>Password updated</h2><p>Your password has been successfully updated. You can now log in with your new password.</p><a class="btn" href="#/login?email=${encodeURIComponent(v.email)}">Back to Login</a></div>`;
      wrap.querySelector('.auth-card').innerHTML = '';
      wrap.querySelector('.auth-card').appendChild(success);
      IRL.toast.ok('Password updated successfully');
    });
    const wrap = authShell({ title: 'Reset your password', sub: 'Enter the reset code and choose a new password.', form: F.el, foot: h`<a href="#/forgot-password">Request a new code</a><span class="auth-foot-separator">·</span><a href="#/login">Back to Login</a>`, minimal: true });
    wrap.querySelector('.auth-form').appendChild(PG.node(h`<div class="auth-actions">${UI.btn({ label: 'Reset Password', icon: 'key-round', attrs: `data-act="${act}"` })}${UI.btn({ label: 'Open my outbox', variant: 'ghost', icon: 'mail', onClick: () => outbox(F.values().email || email) })}</div>`));
    [F.input('password'), F.input('confirmPassword')].filter(Boolean).forEach((input) => {
      const field = input.closest('.field');
      field.classList.add('password-field');
      const toggle = U.el`<button type="button" class="password-toggle" aria-label="Show password" aria-pressed="false">${ic('eye', 18)}</button>`;
      input.parentElement.appendChild(toggle);
      toggle.addEventListener('click', () => { const visible = input.type === 'text'; input.type = visible ? 'password' : 'text'; toggle.setAttribute('aria-label', visible ? 'Show password' : 'Hide password'); toggle.setAttribute('aria-pressed', visible ? 'false' : 'true'); toggle.innerHTML = ic(visible ? 'eye' : 'eye-off', 18).__raw; input.focus(); });
    });
    return wrap;
  } });
})();
