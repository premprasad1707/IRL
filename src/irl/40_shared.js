/* ===================== IRL SHARED PAGE HELPERS =====================
   Used by every page module: reference lists, visibility rules, cards, saving/liking, pagination,
   filter bars, access levels for documents and small modal helpers. Nothing here talks to a network. */
const PG = IRL.pg = (() => {
  const api = {};
  const raw = U.raw, esc = U.esc, h = U.h;
  const ic = (name, size = 18) => IRL.icon(name, size); // raw markup, safe to interpolate in U.h templates
  const ics = (name, size = 18) => IRL.icon(name, size).__raw; // plain string for concatenation
  Object.assign(api, { ic, ics, raw, esc, h });
  api.node = (html) => { const t = document.createElement('template'); t.innerHTML = api.str(html).trim(); return t.content.firstElementChild; };
  api.page = (inner, className = 'irl-page') => api.node(h`<div class="${className}">${raw(inner)}</div>`);
  api.str = (v) => (v && v.__raw !== undefined ? v.__raw : String(v ?? ''));

  /* ---------- reference data ---------- */
  api.STATES = Object.keys(SEED.REGION).sort();
  api.REGION = SEED.REGION;
  api.region = (state) => SEED.REGION[state] || 'Other';
  api.REGIONS = [...new Set(Object.values(SEED.REGION))].sort();
  api.ORG_GROUPS = ['Government departments', 'Public sector organizations', 'Private companies', 'Research institutions', 'Universities', 'NGOs', 'Industry experts', 'Investors', 'Sponsors', 'Incubators'];
  api.orgGroup = (o) => {
    const t = String((o && o.type) || '').toLowerCase();
    if (/incubat/.test(t)) return 'Incubators';
    if (/sponsor/.test(t)) return 'Sponsors';
    if (/investor/.test(t)) return 'Investors';
    if (/expert/.test(t)) return 'Industry experts';
    if (/ngo|non-profit|trust/.test(t)) return 'NGOs';
    if (/universit|college|institute of/.test(t)) return 'Universities';
    if (/private|company|corporation|startup/.test(t)) return 'Private companies';
    if (/research|council|laborator|defence|space|regulator|think tank|network/.test(t)) return 'Research institutions';
    if (/public sector|undertaking/.test(t)) return 'Public sector organizations';
    return 'Government departments';
  };
  api.catOptions = () => T.categories().map((c) => ({ value: c.id, label: c.name }));
  api.catName = (id) => (T.get(id) || {}).name || id || 'Uncategorised';
  api.catIcon = (id) => (T.get(id) || {}).icon || 'tag';
  api.stateOptions = () => api.STATES.map((s) => ({ value: s, label: s }));
  api.orgOptions = ({ includePublic = false } = {}) => S.filter('organizations', (o) => !o.deletedAt && (o.listing !== 'public-info' || includePublic)).sort((a, b) => a.name.localeCompare(b.name)).map((o) => ({ value: o.id, label: o.name + (o.verified ? ' · verified' : '') }));
  api.user = (id) => (id ? S.get('users', id) : null);
  api.userName = (id, fallback = 'IRL member') => { const u = api.user(id); return u ? u.name : fallback; };
  api.org = (id) => (id ? S.get('organizations', id) : null);
  api.problem = (id) => S.get('problems', id);
  api.project = (id) => S.get('projects', id);
  api.userLabel = (id) => { const u = api.user(id); return u ? `${u.name} (${u.id})` : 'IRL member'; };

  /* ---------- status vocabulary ---------- */
  api.PROBLEM_FLOW = ['Submitted', 'Under Review', 'Published'];
  api.PROBLEM_OUTCOMES = ['Rejected'];
  api.SEVERITY = ['Low', 'Medium', 'High', 'Critical'];
  api.PRIORITY = ['Low', 'Medium', 'High', 'Urgent'];
  api.PROJECT_FLOW = ['Draft', 'Submitted', 'Under Review', 'Published', 'Revision Required', 'Approved', 'Sponsored', 'In Development', 'Testing', 'Deployed', 'Completed'];
  api.PROJECT_PUBLIC = ['Published', 'Approved', 'Sponsored', 'In Development', 'Testing', 'Deployed', 'Completed'];
  api.APPT_FLOW = ['Draft', 'Submitted', 'Under Review', 'Confirmed', 'Scheduled', 'Completed', 'Follow-up', 'Closed'];
  api.APPT_OUTCOMES = ['More Information Required', 'Rejected', 'Cancelled', 'Rescheduled'];
  api.SP_TYPES = ['Government grants', 'Private sponsorship', 'Research funding', 'Prototype development funding', 'Equipment support', 'Mentorship', 'Technical support', 'Incubation', 'Infrastructure support'];
  api.SP_FLOW = ['Draft', 'Submitted', 'Under Review', 'Approved', 'Agreement Pending', 'Active', 'Completed'];
  api.SP_EXTRA = ['Additional Information Required', 'Rejected', 'Withdrawn'];
  api.PAY_STATUS = ['Pending', 'Processing', 'Successful', 'Failed', 'Refunded', 'Cancelled'];
  api.ACCESS_LEVELS = ['Private', 'Project Team', 'Selected Organization', 'Authorized Evaluators', 'Public'];
  api.ACCESS_HINT = {
    'Private': 'Only you (and a platform administrator for moderation) can open it.',
    'Project Team': 'You, the project owner and the collaborators listed on the project.',
    'Selected Organization': 'The project team plus the representatives of the organizations you select.',
    'Authorized Evaluators': 'Reviewers, mentors and sponsors evaluating an application that includes the document.',
    'Public': 'Any signed-in IRL member can open it. Never use this for personal or confidential material.',
  };
  api.isPublicProblem = (p) => !!p && !p.deletedAt && ['Published', 'Verified', 'Approved'].includes(p.status);
  api.isPublicProject = (pr) => !!pr && !pr.deletedAt && pr.visibility === 'public' && api.PROJECT_PUBLIC.includes(pr.status);
  api.publicProjects = () => S.filter('projects', api.isPublicProject).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  api.publicProblems = () => S.filter('problems', api.isPublicProblem).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  api.myProjects = (user) => S.filter('projects', (p) => p.ownerId === user.id || (p.collaborators || []).some((c) => c.userId === user.id)).sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  api.isModerator = (user) => !!user && (user.roles.includes('admin') || user.roles.includes('moderator'));

  /* ---------- saving, liking, view counting ---------- */
  api.isSaved = (userId, projectId) => !!S.find('saved_projects', (s) => s.userId === userId && s.projectId === projectId);
  api.toggleSave = (userId, projectId) => {
    const row = S.find('saved_projects', (s) => s.userId === userId && s.projectId === projectId);
    const pr = S.get('projects', projectId);
    if (row) {
      S.remove('saved_projects', row.id);
      if (pr) S.update('projects', projectId, { saves: Math.max(0, (pr.saves || 0) - 1) });
    } else {
      S.insert('saved_projects', { __prefix: 'SAV', userId, projectId, at: U.nowISO() });
      if (pr) S.update('projects', projectId, { saves: (pr.saves || 0) + 1 });
      IRL.activity.record('save.project', projectId);
    }
    return !row;
  };
  api.toggleLike = (table, row, userId) => {
    const set = new Set(row.likes || []); if (set.has(userId)) set.delete(userId); else set.add(userId);
    S.update(table, row.id, { likes: [...set] }); return set.has(userId);
  };
  const seenKey = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const markSeen = (k) => { try { sessionStorage.setItem(k, '1'); } catch (e) { /* storage unavailable */ } };
  api.trackView = (table, row, type) => {
    const key = `irl.seen.${table}.${row.id}`; if (seenKey(key)) return row.views || 0;
    markSeen(key); const views = (row.views || 0) + 1; S.update(table, row.id, { views }); IRL.activity.record(type, row.id); return views;
  };
  api.lazy = (root) => { if (!root) return; root.querySelectorAll('img[data-thumb]').forEach((img) => T.lazyThumb(img, T.get(img.dataset.thumb) || T.get('default'))); };

  /* ---------- cards ---------- */
  const catChip = (id) => { const t = T.get(id) || T.get('other'); return raw(h`<span class="chip-static" style="--cat-accent:${t.accent}">${ic(t.icon, 13)}<span>${t.name}</span></span>`); };
  api.catChip = catChip;
  api.saveButton = (user, projectId, { onChange = null } = {}) => UI.btn({ label: api.isSaved(user.id, projectId) ? 'Saved' : 'Save', icon: api.isSaved(user.id, projectId) ? 'bookmark-check' : 'bookmark', variant: 'ghost', size: 'sm', title: 'Save this project to your account', onClick: () => { const on = api.toggleSave(user.id, projectId); IRL.toast.ok(on ? 'Project saved' : 'Removed from saved projects'); if (onChange) onChange(on); else R.refresh({ keepScroll: true }); } });
  api.problemCard = (p, user) => h`<article class="pcard">
    <a class="pcard-img" href="${R.href('/problems/' + p.id)}" tabindex="-1" aria-hidden="true"><img data-thumb="${p.category}" alt=""><span class="pcard-cat">${catChip(p.category)}</span></a>
    <div class="pcard-body">
      <div class="pcard-kicker">${UI.statusPill(p.status)}<span class="pill pill-${{ Critical: 'danger', High: 'warn', Medium: 'info', Low: 'neutral' }[p.severity] || 'neutral'}">Severity: ${p.severity}</span>${p.demo ? raw('<span class="badge b-demo">Demo</span>') : ''}</div>
      <h3 class="pcard-title"><a href="${R.href('/problems/' + p.id)}">${p.title}</a></h3>
      <div class="pcard-meta small muted">${ic('map-pin', 14)}<span>${p.location || '—'}</span></div>
      <p class="pcard-text">${U.clampText(p.description, 150)}</p>
      <div class="pcard-foot"><span class="small muted">${U.num(p.views || 0)} views · ${U.num(p.saves || 0)} saves</span><span class="row">${catChip(p.category)}${UI.btn({ label: 'View problem', icon: 'arrow-right', size: 'sm', href: '/problems/' + p.id })}</span></div>
    </div></article>`;
  api.projectCard = (pr, user, { showSave = true } = {}) => {
    const owner = api.user(pr.ownerId); const t = T.get(pr.category) || T.get('other');
    return h`<article class="pcard" data-cat="${t.id}">
      <a class="pcard-img" href="${R.href('/projects/' + pr.id)}" tabindex="-1" aria-hidden="true"><img data-thumb="${t.id}" alt=""><span class="pcard-cat">${catChip(t.id)}</span></a>
      <div class="pcard-body">
        <div class="pcard-kicker">${UI.statusPill(pr.status)}<span class="pill pill-neutral">${pr.stage || 'Idea'}</span>${pr.demo ? raw('<span class="badge b-demo">Demo</span>') : ''}</div>
        <h3 class="pcard-title"><a href="${R.href('/projects/' + pr.id)}">${pr.title}</a></h3>
        <div class="pcard-meta small muted">${UI.avatar(owner ? owner.name : 'IRL', 'xs', owner ? owner.avatarColor : null)}<span>${owner ? owner.name : 'IRL member'}</span><span aria-hidden="true">·</span>${ic('map-pin', 14)}<span>${pr.location || '—'}</span></div>
        <p class="pcard-text">${U.clampText(pr.problem || pr.solution, 130)}</p>
        <div class="pcard-foot"><span class="small muted">${U.num(pr.views || 0)} views · ${U.num(pr.saves || 0)} saves</span><span class="row">${showSave && user ? raw(api.saveButton(user, pr.id).__raw) : ''}${UI.btn({ label: 'View project', icon: 'arrow-right', size: 'sm', href: '/projects/' + pr.id })}</span></div>
      </div></article>`;
  };
  api.section = (title, cards, { more = null, sub = '', id = '' } = {}) => h`<section class="landing-section"${id ? raw(` id="${esc(id)}"`) : ''}><div class="section-head"><div><h2>${title}</h2>${sub ? raw(h`<div class="small muted">${sub}</div>`) : ''}</div>${more ? raw(UI.btn({ label: more.label, href: more.href, variant: 'ghost', size: 'sm', icon: 'arrow-right' }).__raw) : ''}</div>${cards.length ? raw(h`<div class="cards cards-3">${cards.map((c) => raw(c)).join('')}</div>`) : raw(UI.empty('inbox', 'Nothing here yet', 'Records appear as members add them.'))}</section>`;

  /* ---------- pagination + filter bar ---------- */
  api.paged = (items, query, { key = 'page', size = 9 } = {}) => {
    const pages = Math.max(1, Math.ceil(items.length / size)); const page = U.clamp(parseInt(query[key], 10) || 1, 1, pages);
    return { slice: items.slice((page - 1) * size, page * size), page, pages, total: items.length, from: items.length ? (page - 1) * size + 1 : 0, to: Math.min(page * size, items.length) };
  };
  api.pager = (pg, { key = 'page', anchor = null } = {}) => (pg.pages > 1 ? raw(UI.pager({ page: pg.page, pages: pg.pages, total: pg.total, from: pg.from, to: pg.to, onPage: (n) => R.setQuery({ [key]: n > 1 ? n : null }, { replace: true }) })) : '');
  api.bindPager = (root, anchor) => { if (!root || !anchor) return; root.querySelectorAll('.pager button').forEach((b) => b.addEventListener('click', () => { const el = root.querySelector(anchor); if (el) el.scrollIntoView({ block: 'start' }); })); };
  // a compact bar: search text + select filters; every control writes to the URL so views stay shareable
  api.filters = (query, defs, { placeholder = 'Search…', searchKey = 'q', actions = '' } = {}) => {
    const clear = () => R.setQuery(Object.fromEntries([searchKey, ...defs.map((d) => d.key), 'page'].map((k) => [k, null])), { replace: true });
    const search = (now) => { const v = inp.value.trim(); if (v === (query[searchKey] || '')) return; api.refocusNext = true; R.setQuery({ [searchKey]: v || null, page: null }, { replace: true }); };
    const selectHtml = defs.filter((d) => !d.more).map((d) => {
      const cur = String(query[d.key] || '');
      const opts = (d.options || []).map((o) => h`<option value="${o.value}"${cur === String(o.value) ? raw(' selected') : ''}>${o.label}</option>`).join('');
      return h`<label><span>${d.label}</span><select data-filter="${d.key}"><option value="">All</option>${raw(opts)}</select></label>`;
    }).join('');
    const moreDefs = defs.filter((d) => d.more);
    const moreHtml = moreDefs.map((d) => {
      const cur = String(query[d.key] || '');
      const opts = (d.options || []).map((o) => h`<option value="${o.value}"${cur === String(o.value) ? raw(' selected') : ''}>${o.label}</option>`).join('');
      return h`<label><span>${d.label}</span><select data-filter="${d.key}"><option value="">All</option>${raw(opts)}</select></label>`;
    }).join('');
    const moreOpen = moreDefs.some((d) => query[d.key]);
    const moreBlock = moreDefs.length ? h`<details class="more-filters"${moreOpen ? raw(' open') : ''}><summary>${ic('funnel', 14)}<span>More filters</span>${moreOpen ? raw(h`<span class="pill pill-accent">active</span>`) : ''}</summary><div class="row wrap">${raw(moreHtml)}</div></details>` : '';
    const bar = api.node(h`<div class="filters" role="search">
      <label class="search"><span class="sr-only">${placeholder}</span>${ic('search', 15)}<input id="filter-q" type="search" value="${query[searchKey] || ''}" placeholder="${placeholder}" autocomplete="off"></label>
      ${raw(selectHtml)}${raw(moreBlock)}
      <div class="filters-actions">${raw(actions)}${UI.btn({ label: 'Clear', variant: 'ghost', size: 'sm', icon: 'rotate-ccw', onClick: clear })}</div>
    </div>`);
    const inp = bar.querySelector('#filter-q');
    inp.addEventListener('input', U.debounce(search, 350));
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); search(); } });
    bar.querySelectorAll('select[data-filter]').forEach((s) => s.addEventListener('change', () => R.setQuery({ [s.dataset.filter]: s.value || null, page: null }, { replace: true })));
    return bar;
  };
  api.refocus = (root) => { if (!api.refocusNext || !root) return; api.refocusNext = false; setTimeout(() => { const i = root.querySelector('#filter-q'); if (i && i.isConnected) { i.focus(); const n = i.value.length; try { i.setSelectionRange(n, n); } catch (e) { /* not supported */ } } }, 0); };
  api.chipRow = (items) => h`<div class="chip-row">${raw(items.map((c) => c).join(''))}</div>`;

  /* ---------- documents ---------- */
  api.docCanSee = (doc, user) => {
    if (!doc || !user) return false;
    if (doc.deletedAt) return false;
    if (user.roles.includes('admin')) return true;
    if (doc.ownerId === user.id || doc.uploadedBy === user.id) return true;
    const pr = doc.projectId ? S.get('projects', doc.projectId) : null;
    const team = (pr && (pr.ownerId === user.id || (pr.collaborators || []).some((c) => c.userId === user.id))) || (doc.ownerId && doc.ownerId === user.id);
    const level = doc.accessLevel || 'Private';
    if (level === 'Public') return true;
    if (level === 'Project Team') return !!team;
    if (level === 'Selected Organization') { const org = A.org(user); return !!team || (!!org && (doc.allowedOrgIds || []).includes(org.id)); }
    if (level === 'Authorized Evaluators') return !!team || ['moderator', 'mentor', 'sponsor'].some((r) => user.roles.includes(r)) || (doc.evaluatorIds || []).includes(user.id);
    return false;
  };
  api.logDocAccess = (doc, user, action, note = '') => S.insert('document_access_logs', { __prefix: 'DAL', documentId: doc.id, documentName: doc.name, userId: user.id, userName: user.name, action, note, at: U.nowISO() });
  api.fileToDoc = (item, extra) => ({
    name: item.name, type: item.type, mimeType: item.type, ext: item.ext, size: item.size, data: item.data || null, text: item.text || null, width: item.width || null, height: item.height || null,
    untrusted: !!item.untrusted, version: 1, deletedAt: null, accessLevel: 'Private', allowedOrgIds: [], ...extra,
  });

  /* ---------- small helpers ---------- */
  const timers = new Set(); // page-level timers (carousels, refresh ticks) are stopped whenever a new page renders
  api.every = (fn, ms) => { const id = setInterval(fn, ms); timers.add(id); return id; };
  api.stopTimer = (id) => { clearInterval(id); timers.delete(id); };
  api.clearTimers = () => { timers.forEach((id) => clearInterval(id)); timers.clear(); };
  api.wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));
  api.inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: Number(n || 0) % 1 ? 2 : 0 });
  api.clean = (obj) => { const out = {}; Object.entries(obj).forEach(([k, v]) => { out[k] = typeof v === 'string' ? v.trim() : v; }); return out; };
  api.email = async (to, templateKey, data, meta = {}) => { const row = await N.email(to, templateKey, data, meta); return S.get('emails', row.id); };
  api.showEmail = (row, title = 'Email preview') => UI.modal({ title, body: h`<div class="callout callout-info">${ic('info', 16)}<div><b>Preview mode.</b> Email delivery is not connected in this demo, so the message is saved locally for review.</div></div><dl class="kv"><dt>To</dt><dd>${row.to}</dd><dt>Subject</dt><dd>${row.subject}</dd><dt>Status</dt><dd>${row.status === 'outbox' ? 'Preview ready' : row.status}</dd></dl><pre class="mail-preview">${row.text}</pre>`, actions: UI.btn({ label: 'Close', variant: 'soft', onClick: UI.closeModal }), wide: true });
  api.modalForm = ({ title, fields, values = {}, submitLabel = 'Save', wide = false, cols = 2, onSubmit, intro = '' }) => {
    const F = UI.form(fields, { values, cols });
    const submitAct = UI.act(() => F.submit());
    const m = UI.modal({ title, wide, body: '', actions: UI.btn({ label: 'Cancel', variant: 'ghost', onClick: () => m.close() }).__raw + `<button type="button" class="btn" data-act="${submitAct}">${ics('check', 16)}<span>${esc(submitLabel)}</span></button>` });
    const body = api.node(h`<div class="stack">${intro ? raw(h`<div class="callout callout-info">${intro}</div>`) : ''}<div class="form-host"></div></div>`);
    body.querySelector('.form-host').replaceWith(F.el); m.body.appendChild(body);
    const submit = m.el.querySelector(`[data-act="${submitAct}"]`);
    F.onSubmit(async (vals) => { submit.disabled = true; try { const keep = await onSubmit(vals, F, m); if (keep === false) submit.disabled = false; } catch (err) { console.error('Form submission failed', err); submit.disabled = false; F.setError(Object.keys(F.errors).find((k) => F.errors[k]) || fields[0].name, 'Something went wrong. Please review the form and try again.'); } });
    return { m, F, submit };
  };
  api.host = () => document.getElementById('view');
  return api;
})();
