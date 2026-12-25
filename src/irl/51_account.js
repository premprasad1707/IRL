/* ===================== IRL PAGES (11): Analytics, Account (14 items), Settings, Help/Terms/Privacy, Support tickets, Talent ===================== */
(() => {
  const h = U.h, raw = U.raw, esc = U.esc, ic = PG.ic;
  const hit = (text, qw) => qw.every((w) => U.words(text).some((x) => x.startsWith(w.slice(0, 4))));

  /* ================= analytics (role-adaptive) ================= */
  R.add({
    path: '/analytics', access: 'user', title: 'Analytics', skeleton: 3,
    render: ({ user, query }) => {
      const range = ['7', '30', '90', '365'].includes(query.range) ? Number(query.range) : 30;
      const since = Date.now() - range * 864e5;
      const inRange = (iso) => new Date(iso || 0).getTime() >= since;
      const cat = query.cat && T.get(query.cat) ? query.cat : '';
      const isOrg = user.roles.includes('org_manager') || user.roles.includes('sponsor');
      const isAdmin = PG.isModerator(user);
      const myProjects = PG.myProjects(user);
      const myProblems = S.filter('problems', (p) => p.submittedBy === user.id);
      const myAppts = S.filter('appointments', (a) => a.userId === user.id || (isOrg && a.targetOrganizationId === user.orgId));
      const myApps = S.filter('sponsorship_applications', (a) => a.userId === user.id || (isOrg && canEval(user, a)));
      function canEval(u, a) { const sp = S.get('sponsorships', a.sponsorshipId) || {}; return (PG.org(sp.sponsorId) || {}).id === u.orgId; }
      const scope = isAdmin ? { projects: S.filter('projects', (p) => !p.deletedAt), problems: S.filter('problems', (p) => !p.deletedAt), appts: S.all('appointments'), apps: S.all('sponsorship_applications') } : { projects: myProjects, problems: myProblems, appts: myAppts, apps: myApps };
      const pick = (list) => (cat ? list.filter((x) => x.category === cat || (x.projectId && (PG.project(x.projectId) || {}).category === cat)) : list);
      const viewsSeries = (list) => {
        const filtered = pick(list);
        const days = Math.min(range, 30);
        const spanMs = Math.ceil((range * 864e5) / days);
        const startMs = Date.now() - range * 864e5;
        const labels = [...Array(days)].map((_, i) => new Date(startMs + (i + 1) * spanMs).toISOString().slice(0, 10));
        const values = Array(days).fill(0);
        filtered.forEach((x) => { const ts = new Date(x.createdAt || 0).getTime(); if (!ts || ts < startMs) return; const idx = U.clamp(Math.floor((ts - startMs) / spanMs), 0, days - 1); values[idx] += (x.views || 0) + 1; });
        return { labels, series: [{ name: 'Records and views', values }] };
      };
      const byCat = (list) => { const m = {}; list.forEach((x) => { const c = x.category || (x.projectId ? (PG.project(x.projectId) || {}).category : null) || 'other'; m[c] = (m[c] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([c, v]) => ({ label: PG.catName(c), value: v })); };
      const csvBtn = (name, rowsData) => UI.btn({ label: 'Export CSV', icon: 'download', size: 'sm', variant: 'ghost', onClick: () => U.download(name, U.csv(rowsData), 'text/csv;charset=utf-8') }).__raw;
      const cards = [
        UI.card({ title: 'Activity trend (' + range + ' days)', icon: 'chart-line', actions: csvBtn('irl-activity.csv', [['date', 'records+views']].concat(((vs) => vs.labels.map((l, i) => [l, vs.series[0].values[i]]))(viewsSeries(scope.projects))).map((r) => r)), body: CH.line({ title: 'Activity', labels: viewsSeries(scope.projects).labels, series: viewsSeries(scope.projects).series }) }),
        UI.card({ title: isAdmin ? 'Platform records by category' : 'My records by category', icon: 'chart-pie', actions: csvBtn('irl-categories.csv', [['category', 'count']].concat(byCat(pick(scope.projects)).map((r) => [r.label, r.value]))), body: CH.bar({ title: 'By category', data: byCat(pick(scope.projects)) }) }),
        UI.card({ title: 'Appointments funnel', icon: 'calendar-days', body: CH.funnel({ title: 'Appointments', data: PG.APPT_FLOW.map((st) => ({ label: st, value: pick(scope.appts).filter((a) => (a.history || []).some((e) => e.to === st)).length })) }) }),
        UI.card({ title: 'Sponsorship pipeline', icon: 'hand-coins', body: CH.bar({ title: 'Applications by status', data: PG.SP_FLOW.map((st) => ({ label: st, value: pick(scope.apps).filter((a) => a.status === st).length })), format: (v) => U.num(v) }) }),
        UI.card({ title: 'Filters', icon: 'sliders-horizontal', body: h`<div class="filters"><label><span>Period</span><select id="an-range"><option value="7"${range === 7 ? raw(' selected') : ''}>7 days</option><option value="30"${range === 30 ? raw(' selected') : ''}>30 days</option><option value="90"${range === 90 ? raw(' selected') : ''}>90 days</option><option value="365"${range === 365 ? raw(' selected') : ''}>12 months</option></select></label><label><span>Category</span><select id="an-cat"><option value="">All</option>${raw(PG.catOptions().map((o) => `<option value="${o.value}"${cat === o.value ? ' selected' : ''}>${U.esc(o.label)}</option>`).join(''))}</select></label></div> `}),
        UI.card({ title: isAdmin ? 'Moderation and health' : 'Your next steps', icon: isAdmin ? 'shield-check' : 'milestone', body: isAdmin ? UI.kv([['Open reports', String(S.count('reports', (r) => r.status === 'Open'))], ['Problems in queue', String(S.count('problems', (p) => ['Submitted', 'Under Review'].includes(p.status)))], ['Projects in queue', String(S.count('projects', (p) => ['Submitted', 'Under Review'].includes(p.status)))], ['Verification requests', String(S.count('org_verifications', (v) => v.status === 'Pending'))]]) : UI.listRow({ icon: 'lightbulb', title: 'Innovation Hub', sub: myProjects.length + ' project(s) · ' + myProjects.filter((p) => PG.isPublicProject(p)).length + ' published', href: '/innovation-hub' }) + UI.listRow({ icon: 'circle-alert', title: 'Problem Center', sub: myProblems.length + ' submission(s)', href: '/problem-center' }) + UI.listRow({ icon: 'calendar-days', title: 'Appointments', sub: myAppts.length + ' request(s)', href: '/appointments' }) }),
      ].map(PG.str).join('');
      const root = PG.node(h`<div class="stack">${UI.pageHead({ title: 'Analytics', sub: (isAdmin ? 'Platform-wide' : 'Your own') + ' numbers with date-range and category filters. CSV export included.', icon: 'chart-column' })}${PG.statGrid([{ value: U.num(pick(scope.projects).length), label: 'Projects in scope', icon: 'lightbulb' }, { value: U.num(pick(scope.problems).length), label: 'Problems in scope', icon: 'circle-alert' }, { value: U.num(pick(scope.appts).length), label: 'Appointments', icon: 'calendar-days' }, { value: U.num(pick(scope.apps).length), label: 'Sponsorship applications', icon: 'hand-coins' }])}${raw(cards)}</div>`);
      root.querySelector('#an-range').addEventListener('change', (e) => R.setQuery({ range: e.target.value === '30' ? null : e.target.value }, { replace: true }));
      root.querySelector('#an-cat').addEventListener('change', (e) => R.setQuery({ cat: e.target.value || null }, { replace: true }));
      return root;
    },
  });

  /* ================= account (profile + 14 dashboard items) ================= */
  const ITEMS = [
    ['problems', 'My problems', 'circle-alert', (u) => S.filter('problems', (p) => p.submittedBy === u.id)],
    ['projects', 'My projects', 'lightbulb', (u) => PG.myProjects(u)],
    ['appointments', 'My appointments', 'calendar-days', (u) => S.filter('appointments', (a) => a.userId === u.id)],
    ['applications', 'Sponsorship applications', 'hand-coins', (u) => S.filter('sponsorship_applications', (a) => a.userId === u.id)],
    ['sponsorships', 'Received sponsorships', 'badge-check', (u) => S.filter('sponsorship_applications', (a) => ['Active', 'Completed'].includes(a.status) && a.userId === u.id)],
    ['documents', 'Documents', 'folder', (u) => S.filter('documents', (d) => !d.deletedAt && (d.ownerId === u.id || d.uploadedBy === u.id))],
    ['messages', 'Messages', 'messages-square', (u) => S.filter('conversations', (c) => c.participantIds.includes(u.id))],
    ['notifications', 'Notifications', 'bell', (u) => N.list(u.id)],
    ['payments', 'Payment history', 'wallet', (u) => S.filter('payment_transactions', (t) => t.userId === u.id)],
    ['activity', 'Activity history', 'git-branch', (u) => IRL.activity.of(u.id)],
    ['recommendations', 'AI recommendations', 'sparkles', (u) => S.filter('project_analysis', (a) => myProjIds(u).includes(a.projectId)).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))],
    ['skills', 'Skills development', 'graduation-cap', (u) => S.filter('knowledge_documents', (k) => k.status === 'published').slice(0, 6)],
    ['collaboration', 'Collaboration history', 'handshake', (u) => S.filter('appointments', (a) => ['Completed', 'Follow-up', 'Closed'].includes(a.status) && a.userId === u.id)],
    ['settings', 'Account settings', 'settings', (u) => []],
  ];
  function myProjIds(u) { return PG.myProjects(u).map((p) => p.id); }
  const itemRow = (it, user) => { const list = it[3](user); const first = list[0]; const sub = list.length ? (first && (first.title || first.subject || first.projectName || first.name) ? String(first.title || first.subject || first.projectName || first.name).slice(0, 60) : list.length + ' record(s)') : 'Nothing here yet'; const hrefs = { problems: '/problem-center?view=mine', projects: '/innovation-hub', appointments: '/appointments', applications: '/sponsorship?view=mine', sponsorships: '/sponsorship?view=mine', documents: '/documents', messages: '/messages', notifications: '/notifications', payments: '/payments', activity: '/account?item=activity', recommendations: '/account?item=recommendations', skills: '/knowledge', collaboration: '/appointments', settings: '/settings' }; return UI.listRow({ icon: it[2], title: `${list.length} record${list.length === 1 ? '' : 's'}`, sub, href: hrefs[it[0]] || '/account' }).__raw; };

  R.add({
    path: '/account', access: 'user', title: 'My account', skeleton: 3,
    render: ({ user, query }) => {
      const item = ITEMS.some((i) => i[0] === query.item) ? query.item : '';
      const prof = UI.form([
        { name: 'name', label: 'Full name', required: true, maxLength: 90 },
        { name: 'phone', label: 'Phone', type: 'tel', loose: true },
        { name: 'city', label: 'City' },
        { name: 'state', label: 'State / UT', type: 'select', options: [{ value: '', label: 'Outside India / not set' }].concat(PG.stateOptions()) },
        { name: 'institution', label: 'Institution / organization', maxLength: 120 },
        { name: 'avatarColor', label: 'Avatar colour', type: 'select', options: [{ value: '', label: 'Automatic' }, { value: '#2563EB', label: 'Blue' }, { value: '#10B981', label: 'Green' }, { value: '#F59E0B', label: 'Amber' }, { value: '#8B5CF6', label: 'Violet' }] },
        { name: 'bio', label: 'Short bio', type: 'textarea', rows: 3, maxLength: 400, counter: true, span: true },
        { name: 'interests', label: 'Areas of interest', type: 'multiselect', options: PG.catOptions(), span: true },
        { name: 'skills', label: 'Skills', type: 'tags', maxTags: 12, suggestions: ['Field survey', 'Data analysis', 'Electronics', 'CAD design', 'Community outreach', 'Report writing', 'GIS', 'Python'], span: true },
        { name: 'consentContact', type: 'checkbox', label: 'Consent to be contacted by verified organizations and mentors through IRL (talent discovery)', span: true },
      ], { values: user, cols: 2 });
      const pw = UI.form([
        { name: 'current', label: 'Current password', type: 'password', required: true, strong: false },
        { name: 'next', label: 'New password', type: 'password', required: true, strong: true },
        { name: 'confirm', label: 'Confirm new password', type: 'password', required: true, strong: false, match: 'next' },
      ], { cols: 1 });
      const itemPanel = () => {
        if (!item) return '';
        const it = ITEMS.find((i) => i[0] === item);
        const list = it[3](user);
        let body;
        if (item === 'notifications') body = raw(h`<div class="list">${raw(list.slice(0, 12).map((r) => UI.listRow({ icon: r.type === 'success' ? 'circle-check' : r.type === 'warn' ? 'circle-alert' : 'bell', title: r.title, sub: r.body || '', meta: U.fromNow(r.createdAt), href: r.link || '/notifications' })).join(''))}</div>`);
        else if (item === 'activity') body = UI.timeline(list.slice(0, 12).map((a) => ({ at: a.at, title: a.type + (a.refId ? ' · ' + a.refId : ''), by: '' })));
        else if (item === 'recommendations') body = list.length ? UI.kv(list.slice(0, 3).map((a) => [a.projectId + ' · ' + U.fmtDate(a.createdAt), raw(h`<a href="${R.href('/projects/' + a.projectId)}">open analysis</a>`)])) : raw('<p class="small muted">Run an AI analysis on a project (Innovation Hub → wizard step 11) to store recommendations here.</p>');
        else if (item === 'skills') body = raw(h`<div class="list">${raw(list.map((k) => UI.listRow({ icon: 'book-open', title: k.title, sub: k.summary || '', href: '/knowledge/' + k.id })).join(''))}</div>`);
        else body = list.length ? UI.table({ minWidth: 520, caption: it[1], empty: 'Nothing here yet.', columns: [{ label: 'Record', render: (r) => r.title || r.subject || r.projectName || r.name || r.id }, { label: 'Status/Info', render: (r) => r.status || r.lastText || (r.amount !== undefined ? PG.inr(r.amount) : (r.type || '')) }, { label: 'When', render: (r) => U.fmtDate(r.createdAt || r.at || r.appliedAt) }], rows: list.slice(0, 12) }) : raw('<p class="small muted">Nothing here yet.</p>');
        return UI.card({ title: it[1], icon: it[2], body });
      };
      const root = PG.node(h`<div class="stack">${UI.pageHead({ title: 'My account', sub: `${user.email} · ${user.category} · roles: ${user.roles.map((r) => A.ROLE_LABELS[r] || r).join(', ')}`, icon: 'user', actions: UI.btn({ label: 'Account settings', variant: 'ghost', size: 'sm', href: '/settings' }).__raw })}${item ? itemPanel() : raw(h`<div class="dash-grid">${raw(ITEMS.map((it) => UI.card({ title: it[1], icon: it[2], body: raw(itemRow(it, user)) })).map(PG.str).join(''))}</div>`)}<div class="split"><div class="stack"><div class="glass card"><h3 class="card-title">${ic('user', 18)} Edit profile</h3><div class="form-host" data-prof></div><div class="row form-actions"></div></div></div><aside class="stack aside"><div class="glass card"><h3 class="card-title">${ic('key-round', 18)} Change password</h3><div class="form-host" data-pw></div><div class="row form-actions" data-pwa></div></div><div class="glass card"><h3 class="card-title">${ic('shield-check', 18)} Privacy</h3><p class="small">Your email is never shown publicly. Anonymous submissions hide your name from public listings. Documents stay private until you change their access level. Sessions can be revoked in Settings.</p><div class="row">${raw(UI.btn({ label: 'Open settings', variant: 'ghost', href: '/settings' }))}</div></div></aside></div></div>`);
      const profCard = root.querySelector('[data-prof]').parentElement;
      root.querySelector('[data-prof]').replaceWith(prof.el);
      prof.onSubmit((vals) => { const r = A.updateProfile(Object.assign({}, vals, { skills: prof.state.skills || [] })); if (r) { IRL.toast.ok('Profile saved'); IRL.layout.refreshChrome(); } else IRL.toast.err('Could not save the profile'); });
      const profActs = profCard.querySelector('.form-actions');
      profActs.appendChild(PG.node(UI.btn({ label: 'Save profile', icon: 'check', onClick: () => prof.submit() }).__raw));
      root.querySelector('[data-pw]').replaceWith(pw.el);
      const pwActs = root.querySelector('[data-pwa]');
      pwActs.appendChild(PG.node(UI.btn({ label: 'Update password', icon: 'key-round', onClick: () => pw.submit() }).__raw));
      pw.onSubmit(async (vals) => { const r = await A.changePassword(vals.current, vals.next); if (r && r.ok) { IRL.toast.ok('Password updated'); pw.clearErrors(); pw.set('current', ''); pw.set('next', ''); pw.set('confirm', ''); } else { pw.setError('current', (r && r.error) || 'Could not update the password.'); } });
      return root;
    },
  });

  /* ================= settings ================= */
  R.add({
    path: '/settings', access: 'user', title: 'Settings', skeleton: 3,
    render: ({ user }) => {
      const sessions = A.sessions(user.id);
      const outbox = S.filter('emails', (e) => (e.to || '').toLowerCase() === user.email.toLowerCase()).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 10);
      const ap = UI.card({ title: 'Appearance & wallpaper', icon: 'palette', body: h`<div class="stack"><p class="small">The category wallpaper follows your chosen category; switch it any time from the sidebar button or the category strips. Light and dark themes keep the wallpaper readable with adaptive overlays.</p><div class="row">${raw(UI.btn({ label: T.mode() === 'light' ? 'Switch to dark mode' : 'Switch to light mode', icon: T.mode() === 'light' ? 'moon' : 'sun', variant: 'ghost', onClick: () => { T.setMode(T.mode() === 'light' ? 'dark' : 'light'); R.refresh({ keepScroll: true }); } }))}${raw(UI.btn({ label: 'Pick a category wallpaper', icon: 'image', variant: 'soft', onClick: (e, el) => L.categoryMenu(el) }))}</div></div>` }).__raw;
      const data = UI.card({ title: 'Data (this browser)', icon: 'database', body: h`<div class="stack"><p class="small">Everything lives in this browser's local storage (about ${U.num(S.sizeKB())} KB). Export a backup, import one, or reset to the seeded demo data.</p><div class="row">${raw(UI.btn({ label: 'Export JSON backup', icon: 'download', onClick: () => U.download('irl-backup.json', S.exportJSON(), 'application/json') }))}${raw(UI.btn({ label: 'Import backup', icon: 'upload', variant: 'ghost', onClick: importData }))}${raw(UI.btn({ label: 'Reset demo data', icon: 'trash-2', variant: 'danger', onClick: () => UI.confirm({ title: 'Reset all local data?', message: 'Your records in this browser are removed and the seeded demo data is restored.', okLabel: 'Reset' }).then((ok) => { if (ok) { S.reset(); location.hash = '#/'; R.render(); } }) }))}</div></div>` }).__raw;
      const sess = UI.card({ title: 'Sessions', icon: 'shield-check', body: UI.table({ minWidth: 420, caption: 'Active sessions', empty: 'No sessions.', columns: [{ label: 'Device', render: (s) => (s.id === (A.session && A.session.sessionId) ? 'Current session · ' : '') + U.truncate(s.userAgent || 'Browser', 48) }, { label: 'Created', render: (s) => U.fmtDateTime(s.createdAt) }, { label: 'Expires', render: (s) => U.fmtDateTime(s.expiresAt) }, { label: '', render: (s) => raw(UI.btn({ label: 'Revoke', size: 'sm', variant: 'ghost', onClick: async () => { if (s.id === (A.session && A.session.sessionId)) { await L.logout(); } else { S.update('sessions', s.id, { replacedBy: 'revoked' }); IRL.toast.ok('Session revoked'); R.refresh({ keepScroll: true }); } } }).__raw) }], rows: sessions }) }).__raw;
      const mail = UI.card({ title: 'Email previews', icon: 'mail', sub: 'Messages are saved here for review while email delivery is in demo mode.', actions: '', body: outbox.length ? UI.table({ minWidth: 480, caption: 'Email previews', empty: 'No email.', columns: [{ label: 'Subject', key: 'subject' }, { label: 'Type', render: (e) => e.templateKey }, { label: 'Status', render: (e) => UI.statusPill(e.status, e.status === 'outbox' ? 'Preview ready' : e.status) }, { label: '', render: (e) => raw(UI.btn({ label: 'Open', size: 'sm', variant: 'ghost', onClick: () => PG.showEmail(e, 'Email preview') }).__raw) }], rows: outbox }) : raw('<p class="small muted">No email previews yet.</p>') }).__raw;
      const integ = UI.card({ title: 'Integrations', icon: 'cpu', body: UI.kv([['Google sign-in', 'Demo Google Sign-In (local)'], ['AI assistant', 'Demo assistant'], ['Email delivery', 'Preview mode'], ['Payments', 'Demo / sandbox']]) }).__raw;
      const danger = UI.card({ title: 'Account', icon: 'user', body: h`<div class="stack"><p class="small">Signed in as ${user.email}. Sign out on this device:</p>${raw(UI.btn({ label: 'Sign out', icon: 'log-out', variant: 'soft', onClick: () => L.logout() }))}</div>` }).__raw;
      const root = PG.node(h`<div class="stack">${UI.pageHead({ title: 'Settings', sub: 'Appearance, data, sessions, outbox and integration status.', icon: 'settings' })}<div class="dash-grid">${raw(ap)}${raw(data)}${raw(sess)}${raw(mail)}${raw(integ)}${raw(danger)}</div></div>`);
      function importData() {
        const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json';
        inp.addEventListener('change', () => { const f = inp.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { S.importJSON(String(r.result)); IRL.toast.ok('Backup imported'); IRL.layout.refreshChrome(); R.render(); } catch (err) { console.error('Backup import failed', err); IRL.toast.err('Import failed: this file is not a valid IRL JSON backup.'); } }; r.readAsText(f); });
        inp.click();
      }
      return root;
    },
  });

  /* ================= help center + terms + privacy (public) ================= */
  const helpSections = [
    ['Getting started', 'Create a free account (email + verification code from the outbox), pick your user category, then start in the Problem Center or the Innovation Hub. The sidebar switches category wallpapers without reloading.'],
    ['Accounts & verification', 'Organizations register with an organization category and get a profile that administrators verify. Public listings of real bodies (DRDO, ISRO, DST, CSIR, ICAR, MoEFCC, CPCB, NITI Aayog) use published information only — they are references, not partners.'],
    ['Problem Center', 'Problems use the 20-field format. After submission they wait in the moderation queue; moderators verify and publish, return them for revision or reject them with a note. Eight filters help you find problems: category, location, severity, technology, required skills, organization, date and status.'],
    ['Innovation Hub', 'The 14-step wizard takes you from problem to published project: category, problem, title, problem statement, solution, innovation, technology, prototype, documents, research and testing, AI analysis, organization recommendations, visibility, and save/submit. Projects move through the lifecycle Draft → Submitted → Under Review → Published → … → Completed with a recorded history.'],
    ['Appointments', 'Request meetings with verified organizations using the 17-field form. Representatives review, confirm against bookable slots (double bookings are blocked), reschedule, complete and follow up. Nine email templates drive the notifications — delivered to the local outbox in this build.'],
    ['Sponsorship & payments', 'Nine support types, applications with milestones, utilization and impact reports, agreement records and sandbox disbursement records. Payments are a labelled simulation: SANDBOX invoices, no gateway, no card data, nothing real is charged and nothing is auto-approved.'],
    ['Documents & privacy', 'Five access levels (Private, Project Team, Selected Organization, Authorized Evaluators, Public), access logs, versioning and soft delete. Uploaded text files are treated as untrusted data — IRL never follows instructions inside them.'],
    ['Wallpapers & themes', 'Every category has its own wallpaper (desktop, mobile and thumbnail variants). Switching categories crossfades the wallpaper and recolours accents without a page reload; a gradient fallback appears if an image is missing.'],
    ['Integrations', 'Google sign-in, the AI assistant, email previews, and sandbox payments run in clearly labelled local demo mode.'],
    ['Data & storage', 'All data lives in this browser (local storage). Export a JSON backup from Settings → Data; import it on any device. Demo records are marked with a Demo badge.'],
  ];
  R.add({
    path: '/help', access: 'public', layout: (u) => (u ? 'app' : 'public'), title: 'Help & Support', skeleton: 2,
    render: ({ user }) => {
      const sections = helpSections.map(([t, b], i) => h`<details class="help-item"${i === 0 ? raw(' open') : ''}><summary>${t}</summary><p class="t2">${b}</p></details>`).join('');
      const root = PG.node(h`<div class="stack narrow-xl">${UI.pageHead({ title: 'Help & Support', sub: 'How IRL works, what is real and what is simulated in this build, and where to get help.', icon: 'circle-question-mark', kicker: raw(h`<span class="pill pill-info">${ic('info', 14)} Independent platform — not an official government portal</span>`) })}<div class="glass card">${raw(sections)}</div>${user ? raw(h`<div class="glass card"><h3 class="card-title">${ic('life-buoy', 18)} Still stuck?</h3><p class="small">Open a support ticket — the IRL support team answers in the ticket thread.</p><div class="row">${raw(UI.btn({ label: 'Open Support', href: '/support' }))}</div></div>`) : raw(h`<div class="glass card"><h3 class="card-title">${ic('life-buoy', 18)} Still stuck?</h3><p class="small">Sign in to open a support ticket, or browse the knowledge base.</p><div class="row">${raw(UI.btn({ label: 'Knowledge base', href: '/knowledge', variant: 'ghost' }))}${raw(UI.btn({ label: 'Sign in', href: '/login' }))}</div></div>`)}</div>`);
      return root;
    },
  });

  const legalPage = (title, sub, paras) => ({ access: 'public', layout: (u) => (u ? 'app' : 'public'), title, skeleton: 2, render: () => PG.page(h`<div class="stack narrow-xl">${UI.pageHead({ title, sub, icon: 'scroll-text' })}<div class="glass card">${raw(paras.map((p) => h`<p class="t2">${p}</p>`).join(''))}</div></div>`) });
  R.add(Object.assign({ path: '/terms' }, legalPage('Terms of use', 'The rules for using this demo build.', [
    'IRL – Innovative Research Lab is an independent innovation platform. It is not an official government portal and does not represent any government body.',
    'This build is a static demonstration: accounts, problems, projects, appointments, sponsorship, payments and documents are stored in your browser only. Do not enter confidential or sensitive personal data.',
    'Sample records are marked with a Demo badge. Listings of real public bodies use published information only; no appointment, endorsement or partnership with them is implied, and no private contact details are published.',
    'Content you submit must be yours to share. Moderators may verify, return or remove submissions. Payments in this build are a labelled sandbox simulation — no real money moves.',
  ])));
  R.add(Object.assign({ path: '/privacy' }, legalPage('Privacy', 'What this build stores and where.', [
    'All platform data in this build — accounts, sessions, uploads, messages — is stored in your browser local storage and never sent anywhere. Clearing browser data removes it.',
    'Your email address is used for verification codes, password resets and platform notifications, which are written to the local outbox instead of being sent. Your email is never shown publicly.',
    'Anonymous problem submissions hide the submitter name on public listings; moderators can still see it for review. Documents use explicit access levels, and every open or download is logged for the owner.',
    'Talent discovery only includes members who explicitly consent to being contacted; consent can be withdrawn in My account → Edit profile.',
  ])));

  /* ================= support tickets ================= */
  R.add({
    path: '/support', access: 'user', title: 'Support', skeleton: 3,
    render: ({ user, query }) => {
      const isAgent = A.can('support.view');
      const mine = S.filter('support_tickets', (t) => t.userId === user.id || (isAgent && true)).sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
      const table = UI.table({ minWidth: 640, caption: 'Support tickets', empty: 'No tickets.', columns: [
        { label: 'Ticket', render: (t) => h`<b>${t.id}</b><div class="small muted">${t.subject}</div>` },
        { label: 'From', render: (t) => (t.userId === user.id ? 'You' : PG.userName(t.userId)) },
        { label: 'Category', render: (t) => t.category }, { label: 'Priority', render: (t) => UI.statusPill(t.priority === 'High' ? 'Revision Required' : 'Draft', t.priority) },
        { label: 'Status', render: (t) => UI.statusPill(t.status === 'Answered' ? 'Under Review' : t.status === 'In Progress' ? 'Under Review' : t.status === 'Closed' ? 'Closed' : 'Submitted', t.status) },
        { label: 'Updated', render: (t) => U.fromNow(t.updatedAt) },
        { label: '', render: (t) => raw(UI.btn({ label: 'Open', size: 'sm', variant: 'soft', onClick: () => ticketModal(t) }).__raw) },
      ], rows: mine.slice(0, 20) });
      const root = PG.node(h`<div class="stack">${UI.pageHead({ title: 'Support & tickets', sub: 'Ask the IRL support team about anything on the platform. Agents see the full queue.', icon: 'life-buoy', actions: UI.btn({ label: 'New ticket', icon: 'circle-plus', size: 'sm', onClick: newTicket }).__raw })}${table}</div>`);
      function newTicket() {
        PG.modalForm({ title: 'New support ticket', submitLabel: 'Submit ticket', fields: [
          { name: 'category', label: 'Category', type: 'select', required: true, options: ['Accounts', 'Problem Center', 'Innovation Hub', 'Appointments', 'Sponsorship', 'Payments', 'Documents', 'Wallpapers & themes', 'Organizations', 'Other'].map((x) => ({ value: x, label: x })) },
          { name: 'priority', label: 'Priority', type: 'select', required: true, options: [{ value: 'Low', label: 'Low' }, { value: 'Medium', label: 'Medium' }, { value: 'High', label: 'High' }] },
          { name: 'subject', label: 'Subject', required: true, maxLength: 140 },
          { name: 'body', label: 'Describe the issue', type: 'textarea', required: true, minLength: 20, rows: 4, span: true },
        ], onSubmit: (vals, F2, m) => {
          const t = S.insert('support_tickets', { __prefix: 'TKT', userId: user.id, subject: vals.subject, category: vals.category, body: vals.body, status: 'Open', priority: vals.priority, assignedTo: null });
          const agents = [...new Set([...PG.moderators(), ...S.filter('users', (u) => u.roles.includes('support')).map((u) => u.id)])];
          N.push(agents, { title: 'New support ticket', body: t.subject, type: 'info', link: '/support' });
          IRL.audit.log('ticket.create', t.id, t.id);
          m.close(); IRL.toast.ok('Ticket submitted'); R.refresh({ keepScroll: true });
        } });
      }
      function ticketModal(t) {
        const inter = S.filter('support_interactions', (i2) => i2.ticketId === t.id).sort((a, b) => (a.at > b.at ? 1 : -1)).filter((i2) => !i2.internal || isAgent);
        const thread = inter.map((i2) => h`<div class="chat-msg ${i2.role === 'support' ? 'bot' : 'user'}">${UI.avatar(PG.userName(i2.userId), 'xs')}${raw(`<div><b class="small">${U.esc(PG.userName(i2.userId))}</b> <span class="small muted">${U.esc(U.fromNow(i2.at))}</span><p class="t2 small">${U.esc(i2.body)}</p></div>`)}</div>`).join('');
        const F2 = UI.form([{ name: 'body', label: 'Reply', type: 'textarea', required: true, rows: 3, span: true }], { cols: 1 });
        const m = UI.modal({ title: t.id + ' — ' + t.subject, wide: true, body: '', actions: UI.btn({ label: 'Close', variant: 'ghost', onClick: () => m.close() }).__raw + UI.btn({ label: 'Send reply', icon: 'send', onClick: () => F2.submit() }).__raw });
        const host = PG.node(h`<div class="stack"><p class="small muted">${t.body}</p><div class="chat-log">${raw(thread)}</div><div class="form-host"></div></div>`);
        host.querySelector('.form-host').replaceWith(F2.el);
        m.body.appendChild(host);
        F2.onSubmit((vals) => {
          S.insert('support_interactions', { __prefix: 'SIN', ticketId: t.id, userId: user.id, role: isAgent ? 'support' : 'member', body: vals.body, internal: false, at: U.nowISO() });
          S.update('support_tickets', t.id, { status: isAgent ? 'Answered' : 'In Progress', updatedAt: U.nowISO(), assignedTo: isAgent ? user.id : t.assignedTo });
          if (!isAgent) {
            const agents = [...new Set([...PG.moderators(), ...S.filter('users', (u) => u.roles.includes('support')).map((u) => u.id)])];
            N.push(agents, { title: 'Ticket reply', body: t.id, type: 'info', link: '/support' });
          }
          else { const u2 = PG.user(t.userId); if (u2) { N.push([u2.id], { title: 'Support replied', body: t.id, type: 'info', link: '/support' }); PG.email(u2.email, 'ticket.reply', { id: t.id, name: u2.name, status: 'Answered', note: vals.body }); } }
          m.close(); IRL.toast.ok('Reply sent'); R.refresh({ keepScroll: true });
        });
      }
      return root;
    },
  });

  /* ================= support & talent discovery (consent-based) ================= */
  R.add({
    path: '/support-talent', access: 'user', perm: 'talent.view', forbiddenHint: 'Talent discovery is available to support agents, administrators and mentors.', title: 'Support & talent discovery', skeleton: 3,
    render: ({ user, query }) => {
      const qw = U.words(query.q || '');
      const pool = S.filter('users', (u) => u.status === 'active' && u.consentContact && u.id !== user.id && (!qw.length || hit([u.name, (u.skills || []).join(' '), (u.interests || []).map((c) => PG.catName(c)).join(' ')].join(' '), qw)));
      const consented = pool.map((u) => ({ u, n: PG.myProjects(u).filter((p) => PG.isPublicProject(p)).length })).sort((a, b) => b.n - a.n);
      const table = UI.table({ minWidth: 640, caption: 'Members who consented to be contacted', empty: 'No consented members match.', columns: [
        { label: 'Member', render: (x) => h`<b>${x.u.name}</b><div class="small muted">${x.u.category}${x.u.institution ? ' · ' + x.u.institution : ''}</div>` },
        { label: 'Skills', render: (x) => (x.u.skills || []).join(', ') || '—' },
        { label: 'Interests', render: (x) => (x.u.interests || []).map((c) => PG.catName(c)).join(', ') || '—' },
        { label: 'Projects', render: (x) => String(x.n) },
        { label: '', render: (x) => raw(UI.btn({ label: 'Message', icon: 'messages-square', size: 'sm', variant: 'soft', onClick: () => {
          PG.modalForm({ title: 'Message ' + x.u.name, submitLabel: 'Send', fields: [{ name: 'subject', label: 'Subject', required: true, maxLength: 120 }, { name: 'body', label: 'Message', type: 'textarea', required: true, minLength: 10, rows: 4, span: true }], onSubmit: (vals, F2, m) => {
            const c = S.insert('conversations', { __prefix: 'CON', participantIds: [user.id, x.u.id], subject: vals.subject, lastText: vals.body, lastAt: U.nowISO(), unread: {} });
            S.insert('messages', { __prefix: 'MSG', conversationId: c.id, senderId: user.id, body: vals.body, at: U.nowISO() });
            N.push([x.u.id], { title: 'New message from ' + user.name, body: vals.subject, type: 'info', link: '/messages/' + c.id });
            IRL.audit.log('talent.contact', `Mentor/agent contacted ${x.u.id} (consented)`, x.u.id);
            m.close(); IRL.toast.ok('Message sent'); R.go('/messages/' + c.id);
          } });
        } }).__raw) },
      ], rows: consented });
      const consentNote = UI.card({ title: 'Consent rules', icon: 'shield-check', body: h`<ul class="check-list"><li>${ic('check', 14)}<span>Only members who ticked “consent to be contacted” appear here.</span></li><li>${ic('check', 14)}<span>Every contact creates a normal conversation the member can reply to (or ignore).</span></li><li>${ic('check', 14)}<span>Each contact is written to the audit log with the consenting member's ID.</span></li><li>${ic('check', 14)}<span>Members withdraw consent any time in My account → Edit profile.</span></li></ul>` }).__raw;
      const root = PG.node(h`<div class="stack">${UI.pageHead({ title: 'Support & talent discovery', sub: 'Find consenting members by skills and interests to offer mentorship or help — strictly opt-in.', icon: 'users' })}<div data-bar-slot></div>${table}${raw(consentNote)}</div>`);
      const bar = PG.filters(query, [], { placeholder: 'Search skills, interests, names…' });
      root.querySelector('[data-bar-slot]').replaceWith(bar);
      PG.refocus(root);
      return root;
    },
  });
})();
