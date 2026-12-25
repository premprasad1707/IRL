/* ===================== IRL PAGES (3): Problem Center =====================
   The 20-field problem statement, the 8 filters, drafts, the moderation queue for
   admins/moderators, and the public detail page. Sample rows carry demo:true. */
(() => {
  const h = U.h, raw = U.raw, esc = U.esc, ic = PG.ic, ics = PG.ics;
  IRL.pages = IRL.pages || {};
  const PROBLEM_STATE = ['Ongoing', 'Seasonal', 'Recurring', 'Under attention', 'Escalating', 'Resolved'];
  const ALL_STATUS = ['Draft', 'Submitted', 'Under Review', 'Revision Required', 'Published', 'Rejected'];
  const SEV_KIND = { Critical: 'danger', High: 'warn', Medium: 'info', Low: 'neutral' };
  const SEV_RANK = { Critical: 0, High: 1, Medium: 2, Low: 3 };
  const TECH = ['IoT sensors', 'Solar PV', 'Microcontrollers', 'Machine learning', 'GIS mapping', 'Drone imaging', 'Low-cost filtration', 'Rainwater harvesting', 'Biogas', 'Composting', 'Mobile application', 'Satellite data', 'Low-cost diagnostics', 'Telemedicine', 'Offline-first app'];
  const SKILLS = ['Field survey', 'Data analysis', 'Electronics', 'CAD design', 'Community outreach', 'Report writing', 'GIS', 'Python', 'Hydrology', 'Agronomy', 'Teaching', 'Health care'];
  const SCHEMES = ['Jal Jeevan Mission', 'Swachh Bharat Mission', 'Atal Bhujal Yojana', 'National Solar Mission', 'PM-KUSUM', 'National Clean Air Programme', 'Smart Cities Mission', 'Ayushman Bharat', 'Samagra Shiksha', 'Green India Mission', 'PM Fasal Bima Yojana', 'National Health Mission'];
  const textWords = (p) => U.words([p.title, p.description, p.subcategory, p.village, p.district, p.state].join(' '));
  const inRange = (iso, key) => { const d = new Date(iso).getTime(); if (!isFinite(d)) return true; if (/^\d+$/.test(key)) return Date.now() - d <= Number(key) * 864e5; if (key[0] === 'y') return new Date(d).getFullYear() === Number(key.slice(1)); return true; };
  const orgName = (id) => (PG.org(id) || {}).name || '—';
  const myOrgs = (user) => { const ids = new Set([user.orgId, ...S.filter('org_members', (m) => m.userId === user.id).map((m) => m.orgId)].filter(Boolean)); return [...ids].map((id) => S.get('organizations', id)).filter((o) => o && !o.deletedAt); };
  const verifiedOrgs = (user) => myOrgs(user).filter((o) => o.verified);
  const orgOptionsAll = () => S.filter('organizations', (o) => !o.deletedAt).sort((a, b) => a.name.localeCompare(b.name)).map((o) => ({ value: o.id, label: `${o.name}${o.listing === 'public-info' ? ' (public listing)' : o.verified ? ' · verified' : ''}` }));
  const chips = (arr) => (arr && arr.length ? raw(h`<div class="chip-row">${raw(arr.map((t) => `<span class="chip chip-static" style="--cat-accent:var(--accent)">${U.esc(t)}</span>`).join(''))}</div>`) : raw('<p class="muted small">None recorded.</p>'));
  const notifyMods = (title, body, link) => N.push(PG.moderators(), { title, body, type: 'info', link });

  /* ---------- save (create/update) a problem statement from form state ---------- */
  const saveProblem = (st, user, existing, { draft }) => {
    const orgs = verifiedOrgs(user);
    const orgId = orgs.length === 1 ? (st.asOrg ? orgs[0].id : null) : (st.orgId || null);
    const org = orgId ? S.get('organizations', orgId) : null;
    const d = st.submittedAt ? new Date(`${st.submittedAt}T12:00:00`) : new Date();
    const village = String(st.village || '').trim(), dist = String(st.district || '').trim();
    const patch = {
      title: String(st.title || '').trim(), category: st.category, subcategory: String(st.subcategory || '').trim(),
      description: String(st.description || '').trim(), village, district: dist, state: st.state,
      region: PG.region(st.state), location: `${village}, ${dist} district, ${st.state}`,
      severity: st.severity, priority: st.priority,
      existingSolutions: String(st.existingSolutions || '').trim(), limitations: String(st.limitations || '').trim(),
      requiredTechnology: st.requiredTechnology || [], relatedOrganizations: st.relatedOrganizations || [], governmentSchemes: st.governmentSchemes || [],
      innovationOpportunities: String(st.innovationOpportunities || '').trim(), requiredSkills: st.requiredSkills || [],
      documents: st.documents || [], images: st.images || [], problemStatus: st.problemStatus || 'Ongoing',
      submittedAt: isNaN(d) ? U.nowISO() : d.toISOString(), year: isNaN(d) ? new Date().getFullYear() : d.getFullYear(),
      isAnonymous: !!st.isAnonymous, submittedByType: org ? 'organization' : 'user', organizationId: org ? org.id : null,
    };
    let row;
    if (existing) {
      const resub = !draft && existing.status !== 'Draft';
      row = S.update('problems', existing.id, Object.assign(patch, { status: draft ? 'Draft' : 'Submitted', moderationHistory: resub ? [...(existing.moderationHistory || []), { at: U.nowISO(), by: user.id, byName: user.name, from: existing.status, to: 'Submitted', action: 'resubmit', note: 'Edited by the author and resubmitted' }] : existing.moderationHistory || [] }));
      notifyMods(resub ? 'Problem statement resubmitted' : 'Problem draft updated', `${row.title} · ${PG.catName(row.category)} · ${row.district}, ${row.state}`, resub ? '/problem-center/moderation' : '/problem-center/moderation');
    } else {
      row = S.insert('problems', Object.assign(patch, { __prefix: 'PRB', submittedBy: user.id, status: draft ? 'Draft' : 'Submitted', views: 0, saves: 0, likes: [], verifiedBy: null, verifiedAt: null, moderationNote: '', moderationHistory: [], demo: false }));
      if (!draft) notifyMods('New problem submitted for review', `${row.title} · ${PG.catName(row.category)} · ${row.district}, ${row.state}`, '/problem-center/moderation');
      IRL.activity.record(draft ? 'problem.draft' : 'problem.submit', row.id);
    }
    IRL.audit.log(draft ? 'problem.draft' : existing ? 'problem.resubmit' : 'problem.submit', `${row.id} ${row.title}`, row.id);
    return row;
  };

  /* ---------- the 20-field submission form ---------- */
  const problemFields = (user) => {
    const orgs = verifiedOrgs(user);
    const orgField = orgs.length === 1
      ? { name: 'asOrg', type: 'checkbox', label: `Submit as ${orgs[0].name} — a verified organization submission`, span: true }
      : orgs.length > 1 ? { name: 'orgId', label: 'Submit as a verified organization', type: 'select', span: true, options: [{ value: '', label: 'As myself' }].concat(orgs.map((o) => ({ value: o.id, label: o.name }))) } : null;
    return [
      { name: 'title', label: '1 · Problem title', required: true, maxLength: 160, span: true, placeholder: 'e.g. Tanker-dependent drinking water for a plateau village every summer' },
      { name: 'category', label: '2 · Category', type: 'select', required: true, options: PG.catOptions() },
      { name: 'subcategory', label: '3 · Subcategory', required: true, maxLength: 80, placeholder: 'e.g. Drinking water supply' },
      { name: 'description', label: '4 · Problem description', type: 'textarea', required: true, requiredMsg: 'Describe the problem (at least 80 characters).', minLength: 80, maxLength: 3000, counter: true, rows: 6, span: true, placeholder: 'Who is affected, where, how often, and what harm or cost it causes. Write what has been seen or measured.' },
      { name: 'village', label: '5a · Village / town / locality', required: true, maxLength: 80 },
      { name: 'district', label: '5b · District', required: true, maxLength: 60 },
      { name: 'state', label: '5c · State / union territory', type: 'select', required: true, options: PG.stateOptions() },
      { name: 'severity', label: '6 · Severity', type: 'select', required: true, options: PG.SEVERITY.map((s) => ({ value: s, label: s })), hint: 'How serious is the harm if nothing is done.' },
      { name: 'priority', label: '7 · Priority', type: 'select', required: true, options: PG.PRIORITY.map((s) => ({ value: s, label: s })), hint: 'How urgently a solution is needed.' },
      { name: 'existingSolutions', label: '8 · Existing solutions', type: 'textarea', required: true, requiredMsg: 'Record what is already tried (at least 30 characters).', minLength: 30, rows: 3, span: true, placeholder: 'Schemes in use, local fixes, products already deployed.' },
      { name: 'limitations', label: '9 · Limitations of existing solutions', type: 'textarea', required: true, requiredMsg: 'Explain why the current options are not enough (at least 30 characters).', minLength: 30, rows: 3, span: true },
      { name: 'requiredTechnology', label: '10 · Required technology', type: 'tags', maxTags: 10, suggestions: TECH, hint: 'Press Enter after each item.' },
      { name: 'requiredSkills', label: '11 · Required skills', type: 'tags', maxTags: 10, suggestions: SKILLS },
      { name: 'relatedOrganizations', label: '12 · Related organizations', type: 'search-list', options: orgOptionsAll(), searchPlaceholder: 'Search departments and bodies…', hint: 'Departments or bodies already working on this issue. Public listings carry only published information.' },
      { name: 'governmentSchemes', label: '13 · Relevant government schemes', type: 'tags', maxTags: 8, suggestions: SCHEMES },
      { name: 'innovationOpportunities', label: '14 · Possible innovation opportunities', type: 'textarea', rows: 4, span: true, placeholder: 'What an innovator could build, measure or improve here.' },
      { name: 'documents', label: '15 · Supporting documents', type: 'files', multiple: true, maxFiles: 6, span: true, hint: 'Survey sheets, letters, test reports — PDF, DOC/DOCX, TXT, CSV, images, ZIP, MP4 or code files, up to 800 KB each (browser storage limit).' },
      { name: 'images', label: '16 · Images (site photos)', type: 'files', rule: 'image', maxFiles: 6, span: true, hint: 'Photos are compressed to WebP inside your browser.' },
      { name: 'problemStatus', label: '17 · Current status', type: 'select', required: true, options: PROBLEM_STATE.map((s) => ({ value: s, label: s })) },
      { name: 'submittedAt', label: '18 · Submission date', type: 'date', required: true, maxDate: U.dateInput() },
      { name: 'isAnonymous', type: 'checkbox', label: 'Submit anonymously — your name is hidden on the public listing (moderators can still see it)', span: true },
      orgField,
      { name: 'consent', type: 'checkbox', required: true, labelHtml: 'I confirm this information is true to the best of my knowledge and I have the right to share the attached material.', span: true },
    ].filter(Boolean);
  };

  const problemFormPage = (user, existing) => {
    const isEdit = !!existing;
    const cat = existing ? existing.category : T.currentId();
    const values = existing ? {
      title: existing.title, category: existing.category, subcategory: existing.subcategory, description: existing.description,
      village: existing.village, district: existing.district, state: existing.state, severity: existing.severity, priority: existing.priority,
      existingSolutions: existing.existingSolutions, limitations: existing.limitations,
      requiredTechnology: existing.requiredTechnology || [], requiredSkills: existing.requiredSkills || [], relatedOrganizations: existing.relatedOrganizations || [], governmentSchemes: existing.governmentSchemes || [],
      innovationOpportunities: existing.innovationOpportunities || '', documents: existing.documents || [], images: existing.images || [],
      problemStatus: existing.problemStatus || 'Ongoing', submittedAt: (existing.submittedAt || '').slice(0, 10),
      isAnonymous: !!existing.isAnonymous, asOrg: existing.submittedByType === 'organization', orgId: existing.organizationId || '', consent: true,
    } : { category: cat && cat !== 'default' ? cat : '', state: user.state || '', submittedAt: U.dateInput() };
    const F = UI.form(problemFields(user), { values, cols: 2 });
    const head = UI.pageHead({
      title: isEdit ? 'Edit problem statement' : 'Report a problem',
      sub: 'All 20 fields follow the IRL problem format. After submission the statement goes to the moderation queue before it becomes public.',
      kicker: PG.catChip(cat), icon: 'edit',
      crumbs: [{ label: 'Problem Center', href: '/problem-center' }, { label: isEdit ? 'Edit' : 'Report' }],
      actions: UI.btn({ label: 'Back', variant: 'ghost', size: 'sm', icon: 'arrow-left', href: existing ? '/problems/' + existing.id : '/problem-center' }).__raw,
    });
    const root = PG.node(h`<div class="stack narrow-xl">${head}<div class="glass card form-card"><div class="form-host"></div><div class="row form-actions"></div></div><p class="small muted">${ic('info', 14)} A unique Problem ID is issued when the statement is saved. Drafts stay private; only published statements are public.</p></div>`);
    root.querySelector('.form-host').replaceWith(F.el);
    const acts = root.querySelector('.form-actions');
    acts.append(
      PG.node(UI.btn({ label: isEdit ? 'Save changes' : 'Submit for review', icon: 'send', onClick: () => F.submit() }).__raw),
      PG.node(UI.btn({ label: 'Save as draft', icon: 'pencil', variant: 'ghost', onClick: async () => {
        if (!String(F.state.title || '').trim()) { F.setError('title', 'Add a title before saving a draft.'); return; }
        const row = await saveProblem(F.state, user, existing, { draft: true });
        IRL.toast.ok('Draft saved — find it under “My submissions”'); R.go('/problems/' + row.id);
      } }).__raw),
      PG.node(UI.btn({ label: 'Cancel', variant: 'soft', href: existing ? '/problems/' + existing.id : '/problem-center' }).__raw),
    );
    F.onSubmit(async () => {
      const row = await saveProblem(F.state, user, existing, { draft: false });
      IRL.toast.ok(isEdit ? 'Changes saved and sent back to the moderation queue' : 'Problem submitted — it now waits in the moderation queue');
      R.go('/problems/' + row.id);
    });
    return root;
  };

  /* ---------- moderation review modal ---------- */
  const reviewModal = (p, user, done = null) => {
    const published = S.filter('problems', (x) => x.status === 'Published' && x.id !== p.id).sort((a, b) => a.title.localeCompare(b.title));
    const F = UI.form([
      { name: 'action', label: 'Decision', type: 'radio', required: true, vertical: true, value: 'review', options: [
        { value: 'publish', label: 'Verify and publish — visible to everyone' },
        { value: 'review', label: 'Start review — stays in the queue as Under Review' },
        { value: 'revision', label: 'Return for revision — the author edits and resubmits' },
        { value: 'reject', label: 'Reject — not suitable for the Problem Center' },
        { value: 'duplicate', label: 'Duplicate of another problem' }] },
      { name: 'duplicateOf', label: 'Original problem', type: 'select', required: true, when: (st) => st.action === 'duplicate', options: published.map((x) => ({ value: x.id, label: `${U.truncate(x.title, 70)} (${x.id})` })) },
      { name: 'note', label: 'Note to the author', type: 'textarea', rows: 3, required: true, requiredMsg: 'Write a short note so the author knows what happens next.', minLength: 12, span: true },
    ], { cols: 1 });
    let m;
    m = UI.modal({ title: `Review problem ${p.id}`, wide: true, body: '', actions: UI.btn({ label: 'Cancel', variant: 'ghost', onClick: () => m.close() }).__raw + UI.btn({ label: 'Save decision', icon: 'check', onClick: () => F.submit() }).__raw });
    const intro = PG.node(h`<div class="stack"><dl class="kv"><dt>Title</dt><dd>${p.title}</dd><dt>Location</dt><dd>${p.location}</dd><dt>Category</dt><dd>${PG.catName(p.category)} · ${p.subcategory}</dd><dt>Severity</dt><dd>${p.severity} · ${p.priority}</dd></dl><p class="t2 pre-line">${U.truncate(p.description, 500)}</p><div class="form-host"></div></div>`);
    intro.querySelector('.form-host').replaceWith(F.el); m.body.appendChild(intro);
    F.onSubmit((vals) => {
      const map = { publish: 'Published', review: 'Under Review', revision: 'Revision Required', reject: 'Rejected', duplicate: 'Rejected' };
      const status = map[vals.action];
      const note = vals.action === 'duplicate' ? `Closed as a duplicate of ${vals.duplicateOf}. ${vals.note}` : vals.note;
      const entry = { at: U.nowISO(), by: user.id, byName: user.name, from: p.status, to: status, action: vals.action, note };
      S.update('problems', p.id, { status, moderationNote: note, moderationHistory: [...(p.moderationHistory || []), entry], verifiedBy: vals.action === 'publish' ? user.id : p.verifiedBy, verifiedAt: vals.action === 'publish' ? U.nowISO() : p.verifiedAt });
      const kind = status === 'Published' ? 'success' : status === 'Rejected' ? 'warn' : 'info';
      N.push([p.submittedBy], { title: `Problem ${p.id}: ${status}`, body: note, type: kind, link: '/problems/' + p.id, refType: 'problem', refId: p.id });
      IRL.audit.log('problem.moderate', `${p.id} ${p.status} → ${status}: ${U.truncate(note, 90)}`, p.id);
      m.close(); IRL.toast.ok(`Problem marked ${status}`); if (done) done();
    });
    return m;
  };

  /* ---------- Problem Center list ---------- */
  R.add({
    path: '/problem-center', access: 'public', layout: (u) => (u ? 'app' : 'public'), title: 'Problem Center', skeleton: 3,
    render: ({ user, query }) => {
      const cat = T.currentId(), t = T.get(cat);
      const view = query.view === 'mine' && user ? 'mine' : 'all';
      const isMod = PG.isModerator(user);
      const visible = PG.visibleProblems(user);
      const base = view === 'mine' ? visible.filter((p) => p.submittedBy === user.id || (p.organizationId && myOrgs(user).some((o) => o.id === p.organizationId))) : visible.filter(PG.isPublicProblem);
      const counts = {}; base.forEach((p) => { counts[p.category] = (counts[p.category] || 0) + 1; });
      const qw = U.words(query.q || '');
      const rows = base.filter((p) => (!query.cat || p.category === query.cat) && (!query.state || p.state === query.state) && (!query.region || p.region === query.region) && (!query.severity || p.severity === query.severity) && (!query.tech || (p.requiredTechnology || []).includes(query.tech)) && (!query.skill || (p.requiredSkills || []).includes(query.skill)) && (!query.org || (p.relatedOrganizations || []).includes(query.org)) && (!query.status || p.status === query.status) && (!query.date || inRange(p.submittedAt, query.date)) && (!qw.length || (() => { const tw = textWords(p); return qw.every((w) => tw.some((x) => x.startsWith(w.slice(0, 4)))); })()));
      const sort = query.sort || 'newest';
      rows.sort({ newest: (a, b) => (String(a.submittedAt) < String(b.submittedAt) ? 1 : -1), oldest: (a, b) => (String(a.submittedAt) > String(b.submittedAt) ? 1 : -1), severity: (a, b) => (SEV_RANK[a.severity] ?? 9) - (SEV_RANK[b.severity] ?? 9), views: (a, b) => (b.views || 0) - (a.views || 0) }[sort] || ((a, b) => 0));
      const pg = PG.paged(rows, query, { size: 9 });
      const critical = base.filter((p) => p.severity === 'Critical').length;
      const districts = new Set(base.map((p) => p.district)).size;
      const hero = T.hero(cat, {
        kicker: 'Problem Center',
        title: view === 'mine' ? 'My problem submissions' : query.cat ? `${t.name} problems` : 'Real-world problems, documented by members',
        subtitle: view === 'mine' ? 'Drafts stay private until you submit them for review.' : 'Every statement below follows the 20-field format. Report a problem to add yours — it is reviewed by moderators before it is published.',
        stats: [{ value: U.num(base.length), label: view === 'mine' ? 'My submissions' : 'Problems' }, { value: U.num(critical), label: 'Critical severity' }, { value: U.num(districts), label: 'Districts' }],
      });
      hero.querySelector('.cat-hero-inner').appendChild(PG.node(h`<div class="row wrap">${UI.btn({ label: 'Report a problem', icon: 'circle-plus', variant: 'white', size: 'sm', href: user ? '/problem-center/submit' : R.href('/login', { next: '/problem-center/submit' }) })}${isMod ? UI.btn({ label: 'Moderation queue', icon: 'list-checks', variant: 'glass', size: 'sm', href: '/problem-center/moderation' }) : ''}</div>`));
      const strip = PG.node(h`<div class="cat-strip" role="group" aria-label="Category — filters the list and switches the wallpaper without reloading"></div>`);
      const pick = (id) => R.setQuery({ cat: query.cat === id ? null : id, page: null }, { replace: true });
      strip.append(T.tile('default', { count: base.length, selected: !query.cat, onSelect: () => pick(null) }));
      T.categories().forEach((c) => strip.append(T.tile(c.id, { count: counts[c.id] || 0, selected: query.cat === c.id, onSelect: () => pick(c.id) })));
      // tabs
      const tabAll = h`<a class="tab${view === 'all' ? ' on' : ''}" href="${R.href('/problem-center', Object.assign({}, query, { view: null, page: null }))}">Published problems</a>`;
      const tabMine = user ? h`<a class="tab${view === 'mine' ? ' on' : ''}" href="${R.href('/problem-center', Object.assign({}, query, { view: 'mine', page: null }))}">My submissions<span class="tab-count">${visible.filter((p) => p.submittedBy === user.id).length}</span></a>` : '';
      const tabMod = isMod ? h`<a class="tab" href="${R.href('/problem-center/moderation')}">Moderation queue<span class="tab-count">${S.count('problems', (p) => p.status === 'Submitted' || p.status === 'Under Review')}</span></a>` : '';
      // filters: category lives in the strip; the eight spec filters are the selects
      const techs = [...new Set(visible.flatMap((p) => p.requiredTechnology || []))].sort();
      const skills = [...new Set(visible.flatMap((p) => p.requiredSkills || []))].sort();
      const statusOpts = (view === 'mine' || isMod ? ALL_STATUS : ['Published', 'Under Review', 'Revision Required', 'Rejected']).map((s) => ({ value: s, label: s }));
      const bar = PG.filters(query, [
        { key: 'state', label: 'Location (state)', options: PG.stateOptions() },
        { key: 'severity', label: 'Severity', options: PG.SEVERITY.map((s) => ({ value: s, label: s })) },
        { key: 'status', label: 'Status', options: statusOpts },
        { key: 'region', label: 'Region', options: PG.REGIONS.map((r) => ({ value: r, label: r })), more: true },
        { key: 'tech', label: 'Required technology', options: techs.map((x) => ({ value: x, label: x })), more: true },
        { key: 'skill', label: 'Required skills', options: skills.map((x) => ({ value: x, label: x })), more: true },
        { key: 'org', label: 'Related organization', options: PG.orgOptions({ includePublic: true }), more: true },
        { key: 'date', label: 'Submission date', options: [{ value: '30', label: 'Last 30 days' }, { value: '90', label: 'Last 90 days' }, { value: '365', label: 'Last 12 months' }, { value: 'y2026', label: 'Year 2026' }], more: true },
      ], {
        placeholder: 'Search problems, places, subcategories…',
        actions: h`<label class="sort-box"><span class="sr-only">Sort</span><select id="pc-sort"><option value="newest"${sort === 'newest' ? raw(' selected') : ''}>Sort: newest</option><option value="oldest"${sort === 'oldest' ? raw(' selected') : ''}>Sort: oldest</option><option value="severity"${sort === 'severity' ? raw(' selected') : ''}>Sort: severity</option><option value="views"${sort === 'views' ? raw(' selected') : ''}>Sort: most viewed</option></select></label>`,
      });
      bar.querySelector('#pc-sort').addEventListener('change', (e) => R.setQuery({ sort: e.target.value === 'newest' ? null : e.target.value, page: null }, { replace: true }));
      const listMode = query.mode === 'list';
      const cardsHtml = pg.slice.map((p) => raw(PG.problemCard(p, user))).join('');
      const clearBtn = raw(UI.btn({ label: 'Clear filters', variant: 'ghost', onClick: () => R.setQuery({ state: null, severity: null, status: null, region: null, tech: null, skill: null, org: null, date: null, q: null, page: null }, { replace: true }) }));
      const tableHtml = raw(UI.table({
        minWidth: 860, caption: 'Problem statements', empty: 'No problems match these filters.',
        columns: [
          { label: 'Problem ID', render: (r) => h`<a href="${R.href('/problems/' + r.id)}"><b>${r.id}</b></a>` },
          { label: 'Title', render: (r) => h`<a href="${R.href('/problems/' + r.id)}">${r.title}</a><div class="small muted">${PG.catName(r.category)} · ${r.subcategory}</div>` },
          { label: 'Location', render: (r) => h`<span class="small">${r.location}</span>` },
          { label: 'Severity', render: (r) => h`<span class="pill pill-${SEV_KIND[r.severity] || 'neutral'}">${r.severity}</span>` },
          { label: 'Priority', render: (r) => esc(r.priority) },
          { label: 'Status', render: (r) => UI.statusPill(r.status) },
          { label: 'Submitted', render: (r) => U.fmtDate(r.submittedAt) },
        ], rows: pg.slice }));
      const emptyHtml = raw(UI.empty('search-x', 'No problems match', 'Try clearing a filter, or switch category from the strip above.', clearBtn));
      const gridInner = listMode ? tableHtml : (pg.slice.length ? raw(cardsHtml) : emptyHtml);
      const grid = raw(h`<div class="${listMode ? '' : 'cards cards-3'}">${gridInner}</div>`);
      const root = PG.node(h`<div class="stack"><div data-hero-slot></div><div data-strip-slot></div><div class="tabs">${raw(tabAll)}${raw(tabMine)}${raw(tabMod)}</div><div data-bar-slot></div>${pg.total ? raw(h`<div class="row-between small muted"><span>Showing ${pg.from}–${pg.to} of ${U.num(pg.total)} problem statements</span></div>`) : ''}${grid}${PG.pager(pg)}</div>`);
      root.querySelector('[data-hero-slot]').replaceWith(hero);
      root.querySelector('[data-strip-slot]').replaceWith(strip);
      root.querySelector('[data-bar-slot]').replaceWith(bar);
      PG.bindPager(root);
      PG.lazy(root); PG.refocus(root);
      return root;
    },
  });

  R.add({ path: '/problem-center/submit', access: 'user', perm: 'problem.submit', forbiddenHint: 'Problem submission is open to innovators, organization representatives, mentors and sponsors.', title: 'Report a problem', skeleton: 2, render: ({ user }) => problemFormPage(user, null) });
  R.add({
    path: '/problems/:id/edit', access: 'user', title: 'Edit problem', skeleton: 2,
    render: ({ user, params }) => {
      const p = S.get('problems', params.id);
      const mine = p && (p.submittedBy === user.id || (p.organizationId && myOrgs(user).some((o) => o.id === p.organizationId)));
      if (!p || p.deletedAt || (!mine && !PG.isModerator(user))) return PG.gone('Problem not found', 'This problem statement does not exist or you cannot edit it.');
      if (!mine && !PG.isModerator(user)) return PG.gone('Only the author can edit', 'Moderators can edit published statements from the moderation queue.');
      if (['Published'].includes(p.status) && !PG.isModerator(user)) return PG.gone('This statement is already published', 'Published statements are corrected by moderators. Open the problem page and use Report if something is wrong.');
      return problemFormPage(user, p);
    },
  });

  /* ---------- problem detail ---------- */
  R.add({
    path: '/problems/:id', access: 'public', layout: (u) => (u ? 'app' : 'public'), title: 'Problem statement', skeleton: 4,
    render: ({ user, params, query }) => {
      const p = S.get('problems', params.id);
      const isOwner = !!user && p && (p.submittedBy === user.id || (p.organizationId && user.orgId === p.organizationId));
      const can = p && !p.deletedAt && (PG.isPublicProblem(p) || AI.canSeeProblem(p, user) || (isOwner));
      if (!can) return PG.gone('This problem statement is not available', user ? 'It may have been removed, or it belongs to another member and is still a draft or under review.' : 'Sign in to open it — drafts and statements under review are visible only to their author and the moderators.', { actions: raw(user ? UI.btn({ label: 'Back to Problem Center', href: '/problem-center' }) : UI.btn({ label: 'Sign in', href: R.href('/login', { next: '/problems/' + params.id }) })) });
      PG.trackView('problems', p, 'problem.view');
      const t = T.get(p.category) || T.get('other');
      const isMod = PG.isModerator(user);
      const showName = !p.isAnonymous || isOwner || isMod;
      const submitter = PG.user(p.submittedBy);
      const org = p.organizationId ? PG.org(p.organizationId) : null;
      const who = org ? org.name : showName ? (submitter ? submitter.name : 'IRL member') : 'Anonymous member';
      const canEdit = (isOwner || isMod) && (isMod || ['Draft', 'Submitted', 'Under Review', 'Revision Required'].includes(p.status));
      const related = PG.visibleProjects(user).filter((x) => x.problemId === p.id);
      const liked = user && (p.likes || []).includes(user.id);
      const heroActions = [
        UI.btn({ label: 'Start a project for this problem', icon: 'lightbulb', variant: 'white', size: 'sm', href: user ? R.href('/innovation-hub/new', { problem: p.id }) : R.href('/login', { next: '/innovation-hub/new?problem=' + p.id }) }),
        UI.btn({ label: 'Share', icon: 'share-2', variant: 'glass', size: 'sm', onClick: () => UI.copy(location.href, 'Link copied to the clipboard') }),
      ].map((b) => b.__raw).join('');
      const hero = T.hero(t.id, {
        kicker: 'Problem statement',
        title: p.title,
        subtitle: U.truncate(p.description, 260),
        crumbs: 'Problem Center / ' + p.id,
        actions: heroActions,
        stats: [
          { value: p.severity, label: 'Severity' }, { value: p.priority, label: 'Priority' },
          { value: U.num(p.views || 0), label: 'Views' }, { value: U.num(p.saves || 0), label: 'Bookmarks' },
        ],
      });
      // main column sections
      const orgsList = (p.relatedOrganizations || []).map((id) => {
        const o = PG.org(id); if (!o) return '';
        const pub = o.listing === 'public-info';
        return PG.linkRow(pub ? 'landmark' : 'building', '/organizations/' + o.id, o.name, pub ? (o.ministry ? o.ministry + ' · public listing' : 'Public listing') : `${o.type || 'Organization'}${o.verified ? ' · verified' : ''}`, pub ? 'Official website' : '');
      }).filter(Boolean).join('');
      const docRows = (p.documents || []).map((d, i) => {
        const kind = (d.text !== null && d.text !== undefined && !d.data) ? 'text' : 'file';
        return h`<div class="list-row doc-row">${ic(PG.extIcon(d.ext), 18)}<div class="list-row-main"><b>${d.name}</b><span class="small muted">${d.size ? UI.fmtBytes(d.size) : 'sample file'}</span></div><span class="pill pill-neutral">${kind === 'text' ? 'untrusted text' : 'attachment'}</span>${raw(UI.btn({ label: 'Open', icon: 'external-link', size: 'sm', variant: 'ghost', onClick: () => PG.previewItem(d, 'Supporting document') }).__raw)}</div>`;
      }).join('');
      const imagesHtml = (p.images || []).length ? raw(h`<div class="img-grid">${raw(p.images.map((src, i) => h`<button type="button" class="img-thumb" aria-label="View image ${i + 1}" data-act="${UI.act(() => UI.modal({ title: `Image ${i + 1}`, wide: true, body: h`<img class="modal-img" src="${src}" alt="Problem photo ${i + 1}">` }))}"><img src="${src}" alt="Site photo ${i + 1}" loading="lazy"></button>`).join(''))}</div>`) : raw('<p class="muted small">No images attached.</p>');
      const main = [
        UI.card({ title: 'Problem description', icon: 'file-text', body: h`<p class="t2 pre-line">${p.description}</p>` }),
        UI.card({ title: 'Existing solutions and their limitations', icon: 'search', body: h`<div class="grid-2"><div><b class="small">Existing solutions</b><p class="t2 pre-line">${p.existingSolutions || '—'}</p></div><div><b class="small">Limitations</b><p class="t2 pre-line">${p.limitations || '—'}</p></div></div>` }),
        UI.card({ title: 'Innovation scope', icon: 'lightbulb', body: h`<div class="stack"><div><b class="small">Possible innovation opportunities</b><p class="t2 pre-line">${p.innovationOpportunities || '—'}</p></div><div><b class="small">Required technology</b>${chips(p.requiredTechnology)}</div><div><b class="small">Required skills</b>${chips(p.requiredSkills)}</div><div><b class="small">Relevant government schemes</b>${chips(p.governmentSchemes)}</div></div>` }),
        orgsList ? UI.card({ title: 'Related organizations', icon: 'building', sub: 'Open a profile to see programmes and public websites. Public listings are references, not IRL partners.', body: h`<div class="list">${raw(orgsList)}</div>` }) : '',
        (p.documents || []).length ? UI.card({ title: 'Supporting documents', icon: 'file', body: h`<div class="list">${raw(docRows)}</div>` }) : '',
        UI.card({ title: 'Images', icon: 'image', body: imagesHtml }),
        UI.card({ title: 'Projects addressing this problem', icon: 'lightbulb', body: related.length ? h`<div class="cards">${raw(related.slice(0, 3).map((pr) => PG.projectCard(pr, user)).join(''))}</div>` : UI.empty('lightbulb', 'No project yet', 'Be the first to build an innovation for this problem.', UI.btn({ label: 'Start a project', icon: 'lightbulb', href: user ? R.href('/innovation-hub/new', { problem: p.id }) : '/login' }).__raw) }),
      ].filter(Boolean);
      // aside
      const modRows = isMod || isOwner ? (p.moderationHistory || []).map((e) => ({ at: e.at, title: `${e.from || '—'} → ${e.to}`, text: e.note, by: e.byName || PG.userName(e.by) })) : [];
      const aside = [
        UI.card({ title: 'At a glance', icon: 'list-checks', body: UI.kv([
          ['Location / Region', `${p.location} (${p.region})`], ['Severity', p.severity], ['Priority', p.priority],
          ['Current status', p.problemStatus || 'Ongoing'], ['Submission date', U.fmtDate(p.submittedAt)],
          ['Submitted by', `${who}${org ? ' (verified organization)' : ''}`], ['Moderation status', p.status],
          ...(p.verifiedBy ? [['Verified by', `${PG.userName(p.verifiedBy)} · ${U.fmtDate(p.verifiedAt)}`]] : []),
          ...(p.moderationNote && (isMod || isOwner) ? [['Moderator note', p.moderationNote]] : []),
        ]) }),
        UI.card({ title: 'Actions', icon: 'sliders-horizontal', body: raw(h`<div class="stack">${raw([
          UI.btn({ label: 'Start a project for this problem', icon: 'lightbulb', block: true, href: user ? R.href('/innovation-hub/new', { problem: p.id }) : R.href('/login', { next: '/innovation-hub/new?problem=' + p.id }) }).__raw,
          user ? UI.btn({ label: liked ? 'Liked' : 'Like this problem', icon: 'heart', variant: 'ghost', block: true, onClick: () => { PG.toggleLike('problems', p, user.id); R.refresh({ keepScroll: true }); } }).__raw : '',
          UI.btn({ label: 'Copy link', icon: 'share-2', variant: 'ghost', block: true, onClick: () => UI.copy(location.href, 'Link copied') }).__raw,
          UI.btn({ label: 'Download summary (.txt)', icon: 'download', variant: 'ghost', block: true, onClick: () => U.download(`${p.id}-summary.txt`, summaryText(p), 'text/plain;charset=utf-8') }).__raw,
          canEdit ? UI.btn({ label: 'Edit statement', icon: 'pencil', variant: 'soft', block: true, href: '/problems/' + p.id + '/edit' }).__raw : '',
          PG.flagBtn(user, 'problem', p.id, 'this problem statement').__raw,
        ].join(''))}</div>`) }),
        (isMod || isOwner) && modRows.length ? UI.card({ title: 'Moderation history', icon: 'shield-check', body: UI.timeline(modRows) }) : '',
        isMod ? UI.card({ title: 'Moderator actions', icon: 'shield-check', body: raw(UI.btn({ label: 'Review this statement', icon: 'list-checks', block: true, onClick: () => reviewModal(p, user, () => R.refresh({ keepScroll: true })) })) }) : '',
      ].filter(Boolean);
      const root = PG.node(h`<div class="stack"><div data-hero-slot></div><div class="split"><div class="stack">${raw(main.map(PG.str).join(''))}</div><aside class="stack aside">${raw(aside.map(PG.str).join(''))}</aside></div></div>`);
      root.querySelector('[data-hero-slot]').replaceWith(hero);
      if (query.review && isMod) setTimeout(() => reviewModal(p, user, () => R.refresh({ keepScroll: true })), 80);
      PG.lazy(root);
      return root;
    },
  });

  const summaryText = (p) => [
    'IRL – Innovative Research Lab | Problem statement', 'Unique Problem ID: ' + p.id, 'Title: ' + p.title, '', p.description, '',
    'Location / Region: ' + p.location + ' (' + p.region + ')', 'Category: ' + PG.catName(p.category), 'Subcategory: ' + (p.subcategory || '—'),
    'Severity: ' + p.severity, 'Priority: ' + p.priority, 'Current status: ' + (p.problemStatus || '—'), 'Submission date: ' + U.fmtDate(p.submittedAt), '',
    'Existing solutions:', p.existingSolutions || '—', '', 'Limitations of existing solutions:', p.limitations || '—', '',
    'Required technology: ' + (p.requiredTechnology || []).join(', '), 'Related organizations: ' + (p.relatedOrganizations || []).map(orgName).join(', '),
    'Relevant government schemes: ' + (p.governmentSchemes || []).join(', '), '', 'Possible innovation opportunities:', p.innovationOpportunities || '—', '',
    'Required skills: ' + (p.requiredSkills || []).join(', '),
    'Supporting documents: ' + ((p.documents || []).map((d) => d.name).join(', ') || '—'),
    'Images attached: ' + String((p.images || []).length), 'Moderation status: ' + p.status, '',
    'IRL is an independent platform, not an official government portal.',
  ].join('\n');

  /* ---------- moderation queue ---------- */
  R.add({
    path: '/problem-center/moderation', access: 'user', perm: 'problem.moderate', forbiddenHint: 'The moderation queue is available to administrators and moderators only.', title: 'Problem moderation', skeleton: 2,
    render: ({ user, query }) => {
      const isMod = PG.isModerator(user);
      const tab = ALL_STATUS.includes(query.tab) ? query.tab : 'Submitted';
      const all = S.filter('problems', (p) => !p.deletedAt);
      const counts = Object.fromEntries(ALL_STATUS.map((s) => [s, all.filter((p) => p.status === s).length]));
      const rows = all.filter((p) => p.status === tab).sort((a, b) => (tab === 'Published' ? (String(a.submittedAt) < String(b.submittedAt) ? 1 : -1) : (String(a.submittedAt) > String(b.submittedAt) ? 1 : -1)));
      const pg = PG.paged(rows, query, { size: 12 });
      const tabs = ALL_STATUS.filter((s) => s !== 'Draft').map((s) => h`<a class="tab${tab === s ? ' on' : ''}" href="${R.href('/problem-center/moderation', { tab: s === 'Submitted' ? null : s })}">${s}<span class="tab-count">${counts[s]}</span></a>`).join('');
      const table = UI.table({
        minWidth: 820, caption: `${tab} problem statements`, empty: `No ${tab.toLowerCase()} problems.`,
        columns: [
          { label: 'Problem ID', render: (r) => h`<a href="${R.href('/problems/' + r.id, { review: isMod ? 1 : null })}"><b>${r.id}</b></a>` },
          { label: 'Title', render: (r) => h`<a href="${R.href('/problems/' + r.id, { review: isMod ? 1 : null })}">${r.title}</a><div class="small muted">${PG.catName(r.category)} · ${r.location}</div>` },
          { label: 'Submitted by', render: (r) => h`<span class="small">${r.isAnonymous ? 'Anonymous member' : PG.userName(r.submittedBy)}${r.submittedByType === 'organization' ? ' (organization)' : ''}</span>` },
          { label: 'Severity', render: (r) => h`<span class="pill pill-${SEV_KIND[r.severity] || 'neutral'}">${r.severity}</span>` },
          { label: 'Submitted', render: (r) => U.fmtDate(r.submittedAt) },
          { label: '', render: (r) => raw(UI.btn({ label: 'Review', icon: 'list-checks', size: 'sm', variant: 'soft', onClick: () => reviewModal(r, user, () => R.refresh({ keepScroll: true })) }).__raw) },
        ], rows: pg.slice,
      });
      const recent = S.filter('audit_logs', (l) => l.action === 'problem.moderate').sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 10)
        .map((l) => ({ at: l.at, title: l.detail, by: l.userName }));
      const root = PG.node(h`<div class="stack">
        ${UI.pageHead({ title: 'Moderation queue', sub: 'Verify problem statements before they become public. Repeated submissions can be closed as duplicates.', icon: 'list-checks', crumbs: [{ label: 'Problem Center', href: '/problem-center' }, { label: 'Moderation' }], actions: UI.btn({ label: 'Open Problem Center', variant: 'ghost', size: 'sm', href: '/problem-center' }).__raw })}
        ${PG.statGrid([{ value: counts.Submitted, label: 'Waiting for first review', icon: 'inbox' }, { value: counts['Under Review'], label: 'Under review', icon: 'search' }, { value: counts['Revision Required'], label: 'Revision required', icon: 'pencil' }, { value: counts.Published, label: 'Published', icon: 'circle-check' }, { value: counts.Rejected, label: 'Rejected', icon: 'circle-x' }])}
        <div class="tabs">${raw(tabs)}</div>${table}${PG.pager(pg)}
        ${recent.length ? UI.card({ title: 'Recent moderation activity', icon: 'shield-check', body: UI.timeline(recent) }) : ''}
      </div>`);
      PG.bindPager(root, '.tabs');
      return root;
    },
  });
})();
