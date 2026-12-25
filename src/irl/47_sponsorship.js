/* ===================== IRL PAGES (7): Sponsorship & Funding — nine types, applications, milestones, disbursements =====================
   Nothing is auto-approved: every decision is made by a sponsor/organization evaluator. Money is sandbox-simulated
   and always labelled. Disbursements are recorded, never "sent" — no payment gateway exists in this build. */
(() => {
  const h = U.h, raw = U.raw, esc = U.esc, ic = PG.ic;
  const spOrgs = (user) => {
    if (user && user.roles.includes('admin')) return S.filter('organizations', (o) => !o.deletedAt && o.verified && o.listing !== 'public-info');
    const ids = new Set([user.orgId, ...S.filter('org_members', (m) => m.userId === user.id && (m.canSponsorship || m.role === 'manager')).map((m) => m.orgId)].filter(Boolean));
    return [...ids].map((id) => S.get('organizations', id)).filter((o) => o && !o.deletedAt && o.verified);
  };
  const canEvaluate = (user, app) => { const sp = S.get('sponsorships', app.sponsorshipId) || {}; const o = PG.org(sp.sponsorId); return !!user && (user.roles.includes('admin') || (o && (o.ownerId === user.id || S.filter('org_members', (m) => m.orgId === o.id && m.userId === user.id && m.canSponsorship).length > 0))); };
  const spMail = (app, key, extra = {}) => { const sp = S.get('sponsorships', app.sponsorshipId) || {}; const u = PG.user(app.userId); if (!u) return; PG.email(u.email, key, Object.assign({ id: app.id, name: u.name, sponsorship: sp.title || 'the programme', sponsor: (PG.org(sp.sponsorId) || {}).name || 'the sponsor', note: app.note }, extra)); };
  const appHist = (app, entry) => { const row = S.update('sponsorship_applications', app.id, { history: [...(app.history || []), entry], updatedAt: U.nowISO() }); return row; };
  const notifyEval = (app, title, body) => { const sp = S.get('sponsorships', app.sponsorshipId) || {}; const o = PG.org(sp.sponsorId); const ids = new Set([o && o.ownerId, ...S.filter('org_members', (m) => o && m.orgId === o.id && m.canSponsorship).map((m) => m.userId)]); N.push([...ids].filter(Boolean), { title, body, type: 'info', link: '/sponsorship/applications/' + app.id, refType: 'sponsorship' }); };

  /* ---------- opportunities list ---------- */
  R.add({
    path: '/sponsorship', access: 'user', title: 'Sponsorship & Funding', skeleton: 3,
    render: ({ user, query }) => {
      const view = ['mine', 'queue'].includes(query.view) ? query.view : 'open';
      const open = S.filter('sponsorships', (s) => !s.deletedAt && s.status === 'Active');
      const qw = U.words(query.q || '');
      const rows = open.filter((s) => (!query.type || s.type === query.type) && (!query.cat || s.category === query.cat) && (!qw.length || qw.every((w) => U.words([s.title, s.description, (s.eligibility || []).join(' ')].join(' ')).some((x) => x.startsWith(w.slice(0, 4))))));
      const pg = PG.paged(rows, query, { size: 9 });
      const cards = pg.slice.map((s) => {
        const o = PG.org(s.sponsorId) || {};
        return h`<article class="pcard"><div class="pcard-body"><div class="pcard-kicker">${UI.statusPill('Active')}${raw(`<span class="pill pill-accent">${U.esc(s.type)}</span>`)}${s.demo ? raw('<span class="badge b-demo">Demo</span>') : ''}</div><h3 class="pcard-title"><a href="${R.href('/sponsorship/opportunities/' + s.id)}">${s.title}</a></h3><div class="pcard-meta small muted">${ic('building', 14)}<span>${esc(o.name || '—')}${o.verified ? ' · verified' : ''}</span></div><p class="pcard-text">${U.truncate(s.description, 130)}</p><div class="pcard-foot"><span class="small muted">${s.amountText ? esc(s.amountText) : PG.inr(s.amount)} · ${s.deadline ? 'apply by ' + U.fmtDate(s.deadline) : 'open call'}</span>${raw(UI.btn({ label: 'View & apply', icon: 'arrow-right', size: 'sm', href: '/sponsorship/opportunities/' + s.id }).__raw)}</div></div></article>`;
      }).join('');
      const myApps = S.filter('sponsorship_applications', (a) => a.userId === user.id).sort((a, b) => (String(a.appliedAt) < String(b.appliedAt) ? 1 : -1));
      const evalApps = spOrgs(user).length ? S.filter('sponsorship_applications', (a) => canEvaluate(user, a)).sort((a, b) => (String(a.updatedAt) < String(b.updatedAt) ? 1 : -1)) : [];
      const tabs = UI.tabs([{ id: 'open', label: 'Open opportunities', count: open.length, href: R.href('/sponsorship', { view: null }) }, { id: 'mine', label: 'My applications', count: myApps.length, href: R.href('/sponsorship', { view: 'mine' }) }, ...(spOrgs(user).length ? [{ id: 'queue', label: 'Applications to my organizations', count: evalApps.filter((a) => ['Submitted', 'Under Review', 'Additional Information Required', 'Agreement Pending'].includes(a.status)).length, href: R.href('/sponsorship', { view: 'queue' }) }] : [])], view);
      let center;
      if (view === 'open') {
        const grid = pg.slice.length ? raw(h`<div class="cards cards-3">${raw(cards)}</div>`) : raw(UI.empty('hand-coins', 'No opportunities match', 'Sponsors publish opportunities here; nine types of support are possible.', UI.btn({ label: 'Clear filters', variant: 'ghost', onClick: () => R.setQuery({ type: null, cat: null, q: null, page: null }, { replace: true }) }).__raw));
        center = PG.node(h`<div><div data-bar-slot></div>${pg.total ? raw(h`<div class="small muted">Showing ${pg.from}–${pg.to} of ${U.num(pg.total)}</div>`) : ''}${grid}${raw(PG.pager(pg))}</div>`);
      } else {
        const list = view === 'mine' ? myApps : evalApps;
        const table = UI.table({ minWidth: 720, caption: 'Sponsorship applications', empty: view === 'mine' ? 'No applications yet — open an opportunity to apply.' : 'No applications to your organizations yet.', columns: [
          { label: 'Application', render: (a) => { const sp = S.get('sponsorships', a.sponsorshipId) || {}; return h`<a href="${R.href('/sponsorship/applications/' + a.id)}"><b>${sp.title || a.sponsorshipId}</b></a><div class="small muted">${a.id} · ${view === 'mine' ? ((PG.org(sp.sponsorId) || {}).name || '—') : PG.userName(a.userId)} · ${sp.type || ''}</div>`; } },
          { label: 'Requested', render: (a) => (a.amountRequested ? PG.inr(a.amountRequested) : 'In-kind') },
          { label: 'Status', render: (a) => UI.statusPill(a.status) },
          { label: 'Updated', render: (a) => U.fromNow(a.updatedAt) },
        ], rows: list });
        center = PG.node(h`<div>${table}${view === 'queue' ? raw('<p class="small muted">Evaluators review applications, request information, record agreements and milestones. No application is approved automatically.</p>') : ''}</div>`);
      }
      const root = PG.node(h`<div class="stack">${UI.pageHead({ title: 'Sponsorship & Funding', sub: 'Government grants, private sponsorship, research funding, prototype development funding, equipment support, mentorship, technical support, incubation and infrastructure support.', icon: 'hand-coins', actions: spOrgs(user).length ? UI.btn({ label: 'Publish an opportunity', icon: 'circle-plus', size: 'sm', href: '/sponsorship/manage' }).__raw : '' })}<div data-tabs-slot></div><div data-center-slot></div></div>`);
      root.querySelector('[data-tabs-slot]').appendChild(PG.node(tabs.__raw));
      root.querySelector('[data-center-slot]').appendChild(center.nodeType ? center : PG.node(PG.str(center)));
      if (view === 'open') {
        const bar = root.querySelector('[data-bar-slot]');
        const barEl = PG.filters(query, [
          { key: 'type', label: 'Support type', options: PG.SP_TYPES.map((t) => ({ value: t, label: t })) },
          { key: 'cat', label: 'Category', options: PG.catOptions(), more: true },
        ], { placeholder: 'Search opportunities…' });
        bar.replaceWith(barEl);
      }
      PG.lazy(root); PG.refocus(root);
      return root;
    },
  });

  /* ---------- opportunity detail ---------- */
  R.add({
    path: '/sponsorship/opportunities/:id', access: 'user', title: 'Sponsorship opportunity', skeleton: 4,
    render: ({ user, params }) => {
      const s = S.get('sponsorships', params.id);
      if (!s || s.deletedAt) return PG.gone('Opportunity not found', 'This opportunity does not exist.');
      const o = PG.org(s.sponsorId) || {};
      const myApp = S.find('sponsorship_applications', (a) => a.sponsorshipId === s.id && a.userId === user.id);
      const closed = s.status !== 'Active' || (s.deadline && s.deadline < U.dateInput());
      const root = PG.node(h`<div class="stack">${UI.pageHead({ title: s.title, sub: `${s.type} · ${o.name || ''}${o.verified ? ' (verified profile)' : ''}`, kicker: s.demo ? raw('<span class="badge b-demo">Demo opportunity</span>') : '', icon: 'hand-coins', crumbs: [{ label: 'Sponsorship', href: '/sponsorship' }], actions: (closed || myApp ? '' : UI.btn({ label: 'Apply now', icon: 'send', href: R.href('/sponsorship/apply', { sponsorship: s.id }) }).__raw) + UI.btn({ label: 'Back', variant: 'ghost', size: 'sm', href: '/sponsorship' }).__raw })}<div class="split"><div class="stack">${raw([
        UI.card({ title: 'What is offered', icon: 'hand-coins', body: UI.kv([['Support type', s.type], ['Funding amount', s.amountText || PG.inr(s.amount) || '—'], ['Deadline', s.deadline ? U.fmtDate(s.deadline) : 'Open call'], ['Status', UI.statusPill(s.status)]]) }),
        UI.card({ title: 'Description', icon: 'file-text', body: h`<p class="t2 pre-line">${s.description || '—'}</p>` }),
        UI.card({ title: 'Eligibility', icon: 'list-checks', body: h`<div class="list">${s.eligibility && s.eligibility.length ? raw(s.eligibility.map((x) => `<div class="list-row">${ic('check', 16)}<div class="list-row-main"><b>${U.esc(x)}</b></div></div>`).join('')) : '<p class="muted small">No eligibility published.</p>'}</div> ` }),
        UI.card({ title: 'How the process works', icon: 'git-branch', body: h`<div class="stack">${raw(UI.stepper(PG.SP_FLOW, 0))}<p class="small muted">Draft to Submitted to Under Review to Approved, Agreement Pending, Active, Completed (or Rejected). Every step is decided by a person; milestones and disbursements are recorded with documents and reports.</p></div>` }),
      ].map(PG.str).join(''))}</div><aside class="stack aside">${raw([
        UI.card({ title: 'Sponsor', icon: 'building', body: UI.kv([['Organization', raw(h`<a href="${R.href('/organizations/' + o.id)}">${o.name || '—'}</a>`)], ['Verified', o.verified ? 'Yes' : 'No'], ['Application channels', (o.applicationChannels || []).join('; ') || 'Through IRL']]) }),
        myApp ? UI.card({ title: 'Your application', icon: 'info', body: UI.kv([['Application', raw(h`<a href="${R.href('/sponsorship/applications/' + myApp.id)}"><b>${myApp.id}</b></a>`)], ['Status', UI.statusPill(myApp.status)]]) + '<div class="row" style="padding-top:.5rem">' + UI.btn({ label: 'Open application', href: '/sponsorship/applications/' + myApp.id, size: 'sm' }).__raw + '</div>' }) : '',
        closed ? UI.card({ title: 'Applications closed', icon: 'circle-x', body: '<p class="small">' + esc(s.status !== 'Active' ? 'This opportunity is ' + s.status.toLowerCase() + '.' : 'The deadline (' + U.fmtDate(s.deadline) + ') has passed.') + '</p>' }) : '',
        UI.card({ title: 'Sandbox notice', icon: 'shield-alert', body: '<p class="small">Funding on this build is a <b>simulation</b>. Agreements, milestones and disbursements are recorded as sample records — no real money moves and nothing is approved automatically.</p>' }),
      ].map(PG.str).join(''))}</aside></div></div>`);
      PG.lazy(root);
      return root;
    },
  });

  /* ---------- application form ---------- */
  R.add({
    path: '/sponsorship/apply', access: 'user', title: 'Apply for sponsorship', skeleton: 3,
    render: ({ user, query }) => {
      const open = S.filter('sponsorships', (s) => !s.deletedAt && s.status === 'Active' && (!s.deadline || s.deadline >= U.dateInput()));
      if (!open.length) return PG.gone('No open opportunities', 'There is no open sponsorship opportunity right now. Open ones appear in Sponsorship & Funding.');
      const pre = open.some((s) => s.id === query.sponsorship) ? query.sponsorship : '';
      const myPrj = PG.myProjects(user);
      if (!myPrj.length) return PG.gone('Create a project first', 'You need at least one project in Innovation Hub before applying for sponsorship.', { actions: raw(UI.btn({ label: 'Create a project', icon: 'lightbulb', href: '/innovation-hub/new' })) });
      const F = UI.form([
        { name: 'sponsorshipId', label: 'Opportunity', type: 'select', required: true, options: open.map((s) => ({ value: s.id, label: `${s.title} · ${s.type}` })) },
        { name: 'projectId', label: 'Your project', type: 'select', required: true, options: myPrj.map((p) => ({ value: p.id, label: `${p.title} (${p.id})` })) },
        { name: 'inKind', type: 'checkbox', label: 'This application asks for in-kind support (equipment, mentorship, technical support…) — no cash amount', span: true },
        { name: 'amountRequested', label: 'Amount requested (₹)', type: 'number', min: 0, when: (st) => !st.inKind },
        { name: 'need', label: 'What the support is needed for', type: 'textarea', required: true, minLength: 40, rows: 4, span: true, placeholder: 'Be concrete: items, quantities, sites, and what the support unlocks.' },
        { name: 'documents', label: 'Supporting documents', type: 'files', multiple: true, maxFiles: 6, span: true },
        { name: 'consent', type: 'checkbox', required: true, labelHtml: 'I confirm the information is accurate. I understand a sponsor reviews every application and nothing is auto-approved.', span: true },
      ], { values: { sponsorshipId: pre }, cols: 2 });
      const root = PG.node(h`<div class="stack narrow-xl">${UI.pageHead({ title: 'Apply for sponsorship', sub: 'Applications follow the IRL review workflow. You can save a draft and submit later.', icon: 'hand-coins', crumbs: [{ label: 'Sponsorship', href: '/sponsorship' }, { label: 'Apply' }] })}<div class="glass card"><div class="form-host"></div><div class="row form-actions"></div></div></div>`);
      root.querySelector('.form-host').replaceWith(F.el);
      const acts = root.querySelector('.form-actions');
      const save = ({ draft }) => {
        const v = F.values();
        let row;
        if (draft) row = S.insert('sponsorship_applications', Object.assign(v, { __prefix: 'SPA', userId: user.id, status: 'Draft', amountRequested: v.inKind ? null : Number(v.amountRequested || 0), documents: F.state.documents || [], history: [{ at: U.nowISO(), by: user.id, from: null, to: 'Draft', note: 'Saved as draft' }], note: '', agreement: { status: 'Pending', at: null, reference: '' }, appliedAt: U.nowISO(), reports: [], demo: false }));
        else row = S.insert('sponsorship_applications', Object.assign(v, { __prefix: 'SPA', userId: user.id, status: 'Submitted', amountRequested: v.inKind ? null : Number(v.amountRequested || 0), documents: F.state.documents || [], history: [{ at: U.nowISO(), by: user.id, from: null, to: 'Submitted', note: 'Application submitted' }], note: '', agreement: { status: 'Pending', at: null, reference: '' }, appliedAt: U.nowISO(), reports: [], demo: false }));
        if (!draft) {
          spMail(row, 'sp.received');
          notifyEval(row, 'New sponsorship application', `${(S.get('sponsorships', row.sponsorshipId) || {}).title || ''} · ${PG.userName(user.id)}`);
          IRL.audit.log('sponsorship.apply', `${row.id} for ${row.sponsorshipId}`, row.id);
          IRL.activity.record('sponsorship.apply', row.id);
        }
        return row;
      };
      acts.append(
        PG.node(UI.btn({ label: 'Submit application', icon: 'send', onClick: () => { if (!F.validate()) return; const row = save({ draft: false }); IRL.toast.ok('Application submitted — the sponsor reviews it'); R.go('/sponsorship/applications/' + row.id); } }).__raw),
        PG.node(UI.btn({ label: 'Save as draft', icon: 'pencil', variant: 'soft', onClick: () => { const row = save({ draft: true }); IRL.toast.ok('Draft saved'); R.go('/sponsorship/applications/' + row.id); } }).__raw),
        PG.node(UI.btn({ label: 'Cancel', variant: 'ghost', href: '/sponsorship' }).__raw),
      );
      return root;
    },
  });

  /* ---------- application detail: milestones, reports, agreement, evaluator decisions ---------- */
  R.add({
    path: '/sponsorship/applications/:id', access: 'user', title: 'Sponsorship application', skeleton: 4,
    render: ({ user, params }) => {
      const app = S.get('sponsorship_applications', params.id);
      const sp = app ? S.get('sponsorships', app.sponsorshipId) || {} : null;
      const evaluator = !!app && canEvaluate(user, app);
      const isApplicant = !!app && app.userId === user.id;
      if (!app || (!isApplicant && !evaluator)) return PG.gone('Application not available', 'This application does not exist, or it belongs to another member.');
      const project = app.projectId ? PG.project(app.projectId) : null;
      const milestones = S.filter('sponsorship_milestones', (m) => m.applicationId === app.id).sort((a, b) => (a.dueDate > b.dueDate ? 1 : -1));
      const disb = S.filter('disbursement_records', (d) => d.applicationId === app.id);
      const docs = (app.documents || []);
      const main = [
        UI.card({ title: 'Application', icon: 'file-text', body: UI.kv([
          ['Application ID', raw(h`<b>${app.id}</b>`)], ['Opportunity', raw(h`<a href="${R.href('/sponsorship/opportunities/' + sp.id)}">${sp.title || '—'}</a>`)],
          ['Sponsor', (PG.org(sp.sponsorId) || {}).name || '—'], ['Project', project ? raw(h`<a href="${R.href('/projects/' + project.id)}">${project.title}</a>`) : '—'],
          ['Requested', app.amountRequested ? PG.inr(app.amountRequested) : 'In-kind'], ['Status', UI.statusPill(app.status)],
          ['Applied', U.fmtDate(app.appliedAt)], ['Agreement', ((app.agreement || {}).status || 'Pending') + ((app.agreement || {}).reference ? ' · ' + app.agreement.reference : '')],
          ['Need', raw(h`<span class="pre-line">${app.need || '—'}</span>`)],
        ]) }),
        docs.length ? UI.card({ title: 'Documents', icon: 'file', body: raw(h`<div class="list">${raw(docs.map((d) => h`<div class="list-row doc-row">${ic(PG.extIcon(d.ext), 18)}<div class="list-row-main"><b>${d.name}</b></div>${raw(UI.btn({ label: 'Open', size: 'sm', variant: 'ghost', icon: 'external-link', onClick: () => PG.previewItem(d, 'Application document') }).__raw)}</div>`).join(''))}</div>`) }) : '',
        UI.card({ title: 'Milestones', icon: 'milestone', sub: 'Funding is released against milestones: the applicant submits evidence, the evaluator approves and records the disbursement.', actions: (evaluator && ['Active', 'Completed'].includes(app.status) ? UI.btn({ label: 'Add milestone', icon: 'circle-plus', size: 'sm', variant: 'soft', onClick: addMilestone }).__raw : ''), body: milestones.length ? raw(UI.table({ minWidth: 620, caption: 'Milestones', columns: [
          { label: 'Milestone', key: 'title' }, { label: 'Amount', render: (m) => PG.inr(m.amount), num: true }, { label: 'Due', render: (m) => U.fmtDate(m.dueDate) },
          { label: 'Status', render: (m) => UI.statusPill(m.status === 'Paid' ? 'Completed' : m.status === 'Submitted' ? 'Under Review' : 'Draft', m.status) },
          { label: '', render: (m) => raw(applicantMsButtons(m) + evaluatorMsButtons(m)) },
        ], rows: milestones })) : raw('<p class="small muted">No milestones yet. They are added after an application becomes Active.</p>') }),
        (function(){
          const rows = (app.reports || []).map((r) => ({ r }));
          const items = rows.map(({ r }) => '<div class="list-row">' + ic(r.type === 'impact' ? 'leaf' : 'chart-line', 18) + '<div class="list-row-main"><b>' + esc(r.title) + '</b><span class="small muted">' + esc(r.period || '') + ' · ' + U.fmtDate(r.submittedAt) + '</span></div>' + UI.btn({ label: 'Open', size: 'sm', variant: 'ghost', onClick: () => UI.modal({ title: r.title, wide: true, body: '<p class="t2 pre-line">' + esc(r.text) + '</p>' }) }).__raw + '</div>').join('');
          return UI.card({ title: 'Progress reports', icon: 'chart-line', actions: (isApplicant && ['Active', 'Completed'].includes(app.status) ? UI.btn({ label: 'Add report', icon: 'circle-plus', size: 'sm', variant: 'soft', onClick: addReport }).__raw : ''), body: rows.length ? '<div class="list">' + items + '</div>' : '<p class="small muted">No reports yet.</p>' });
        })(),
        UI.card({ title: 'Disbursement records', icon: 'wallet', body: disb.length ? raw(UI.table({ minWidth: 520, caption: 'Disbursements', columns: [
          { label: 'Record', key: 'id' }, { label: 'Milestone', render: (d) => esc(d.milestoneId) }, { label: 'Amount', render: (d) => PG.inr(d.amount), num: true },
          { label: 'Date', render: (d) => U.fmtDate(d.date) }, { label: 'Method', render: (d) => esc(d.method) },
        ], rows: disb })) : raw('<p class="small muted">No disbursements recorded. Money is never sent by IRL — sponsors record their transfers, and the records appear here and in Payments.</p>') }),
        UI.card({ title: 'History', icon: 'git-branch', body: UI.timeline((app.history || []).map((e) => ({ at: e.at, title: `${e.from || '—'} → ${e.to}`, text: e.note, by: PG.userName(e.by) })) ) }),
      ].filter(Boolean);
      const aside = [
        UI.card({ title: 'Decisions', icon: 'sliders-horizontal', body: h`<div class="stack">${raw([
          evaluator && app.status === 'Submitted' ? UI.btn({ label: 'Take up for review', icon: 'search', block: true, onClick: () => decide('Under Review', 'Taken up by the evaluator') }).__raw : '',
          evaluator && app.status === 'Under Review' ? UI.btn({ label: 'Approve', icon: 'check', variant: 'soft', block: true, onClick: () => decide('Approved', '', true) }).__raw : '',
          evaluator && app.status === 'Under Review' ? UI.btn({ label: 'Request additional information', icon: 'reply', variant: 'ghost', block: true, onClick: () => requestInfo() }).__raw : '',
          evaluator && app.status === 'Under Review' ? UI.btn({ label: 'Reject', icon: 'circle-x', variant: 'danger', block: true, onClick: () => decide('Rejected', '', true) }).__raw : '',
          evaluator && app.status === 'Approved' ? UI.btn({ label: 'Move to agreement pending', icon: 'scroll-text', block: true, onClick: () => decide('Agreement Pending', 'Agreement to be recorded') }).__raw : '',
          evaluator && app.status === 'Agreement Pending' ? UI.btn({ label: 'Record agreement & activate', icon: 'handshake', variant: 'soft', block: true, onClick: recordAgreement }).__raw : '',
          evaluator && app.status === 'Active' ? UI.btn({ label: 'Mark completed', icon: 'circle-check', block: true, onClick: () => decide('Completed', 'Programme completed') }).__raw : '',
          isApplicant && app.status === 'Additional Information Required' ? UI.btn({ label: 'Add the requested information', icon: 'reply', variant: 'soft', block: true, onClick: applicantInfo }).__raw : '',
          isApplicant && app.status === 'Draft' ? UI.btn({ label: 'Submit this draft', icon: 'send', block: true, onClick: () => submitDraft() }).__raw : '',
        ].filter(Boolean).join('') || '<p class="small muted">No decisions available for your role at this stage.</p>')}</div> `}),
        UI.card({ title: 'Workflow', icon: 'git-branch', body: h`<div class="stack">${raw(UI.stepper(PG.SP_FLOW.concat(['Rejected']), Math.max(0, PG.SP_FLOW.indexOf(app.status))))}<p class="small muted">Approved → Agreement Pending → Active happens only after the agreement reference is recorded.</p></div> `}),
      ].filter(Boolean);

      function decide(to, noteDefault, needNote) {
        PG.modalForm({ title: `Decision: ${to}`, submitLabel: `Mark ${to}`, cols: 1, fields: [{ name: 'note', label: 'Note to the applicant', type: 'textarea', required: !!needNote, requiredMsg: 'Write a short note for the applicant.', minLength: needNote ? 10 : 0, rows: 3, span: true, value: noteDefault }], onSubmit: (vals, F2, m) => {
          const entry = { at: U.nowISO(), by: user.id, from: app.status, to, note: vals.note || noteDefault || '' };
          appHist(app, entry); S.update('sponsorship_applications', app.id, { status: to, note: vals.note || noteDefault || app.note });
          const mails = { Approved: 'sp.approved', Rejected: 'sp.rejected', 'Additional Information Required': 'sp.info' };
          if (mails[to]) spMail(app, mails[to], { note: entry.note });
          N.push([app.userId], { title: `Application ${app.id}: ${to}`, body: entry.note || `Status changed to ${to}.`, type: to === 'Rejected' || to === 'Additional Information Required' ? 'warn' : 'success', link: '/sponsorship/applications/' + app.id, refType: 'sponsorship', refId: app.id });
          if (to === 'Active') { const pr = app.projectId ? PG.project(app.projectId) : null; if (pr && pr.status === 'Approved') S.update('projects', pr.id, { status: 'Sponsored', history: [...(pr.history || []), { at: U.nowISO(), by: user.id, action: 'status', from: 'Approved', to: 'Sponsored', note: `Sponsorship ${app.id} active`, status: 'Sponsored' }] }); }
          IRL.audit.log('sponsorship.decision', `${app.id} ${app.status} → ${to}`, app.id);
          m.close(); IRL.toast.ok(`Application marked ${to}`); R.refresh({ keepScroll: true });
        } });
      }
      function requestInfo() { decide('Additional Information Required', '', true); }
      function recordAgreement() {
        PG.modalForm({ title: 'Record the agreement', submitLabel: 'Record & activate', cols: 1, fields: [{ name: 'reference', label: 'Agreement reference', required: true, placeholder: 'e.g. AGE-2026-0001 (sample)' }, { name: 'note', label: 'Note', type: 'textarea', rows: 2, span: true }], onSubmit: (vals, F2, m) => {
          const entry = { at: U.nowISO(), by: user.id, from: app.status, to: 'Active', note: 'Agreement recorded: ' + vals.reference };
          appHist(app, entry);
          S.update('sponsorship_applications', app.id, { status: 'Active', agreement: { status: 'Recorded', at: U.nowISO(), reference: vals.reference } });
          const pr = app.projectId ? PG.project(app.projectId) : null;
          if (pr && pr.status === 'Approved') S.update('projects', pr.id, { status: 'Sponsored', history: [...(pr.history || []), { at: U.nowISO(), by: user.id, action: 'status', from: 'Approved', to: 'Sponsored', note: `Sponsorship ${app.id} active (${vals.reference})`, status: 'Sponsored' }] });
          spMail(app, 'sp.approved', { note: 'Agreement recorded — the application is active.' });
          N.push([app.userId], { title: 'Agreement recorded — sponsorship active', body: `${app.id} is now active (${vals.reference}).`, type: 'success', link: '/sponsorship/applications/' + app.id });
          notifyEval(app, 'Agreement recorded', `${app.id} is now active.`);
          IRL.audit.log('sponsorship.agreement', `${app.id} agreement ${vals.reference}`, app.id);
          m.close(); IRL.toast.ok('Agreement recorded — application active'); R.refresh({ keepScroll: true });
        } });
      }
      function applicantInfo() {
        PG.modalForm({ title: 'Add the requested information', submitLabel: 'Resubmit', cols: 1, fields: [{ name: 'note', label: 'Reply to the sponsor', type: 'textarea', required: true, minLength: 10, rows: 4, span: true }, { name: 'documents', label: 'Attach documents', type: 'files', multiple: true, maxFiles: 6, span: true }], onSubmit: (vals, F2, m) => {
          const merged = (app.documents || []).concat(vals.documents || []);
          appHist(app, { at: U.nowISO(), by: user.id, from: app.status, to: 'Under Review', note: vals.note });
          S.update('sponsorship_applications', app.id, { status: 'Under Review', documents: merged });
          notifyEval(app, 'Information added', `${app.id}: ${vals.note.slice(0, 80)}`);
          m.close(); IRL.toast.ok('Information added — back under review'); R.refresh({ keepScroll: true });
        } });
      }
      function submitDraft() {
        appHist(app, { at: U.nowISO(), by: user.id, from: 'Draft', to: 'Submitted', note: 'Application submitted' });
        S.update('sponsorship_applications', app.id, { status: 'Submitted' });
        spMail(app, 'sp.received'); notifyEval(app, 'New sponsorship application', app.id);
        IRL.toast.ok('Application submitted'); R.refresh({ keepScroll: true });
      }
      function addMilestone() {
        PG.modalForm({ title: 'Add milestone', submitLabel: 'Add milestone', fields: [{ name: 'title', label: 'Milestone', required: true, maxLength: 120 }, { name: 'amount', label: 'Amount (₹)', type: 'number', min: 0, required: true }, { name: 'dueDate', label: 'Due date', type: 'date', required: true }], onSubmit: (vals, F2, m) => {
          S.insert('sponsorship_milestones', { __prefix: 'MS', applicationId: app.id, title: vals.title, amount: Number(vals.amount), dueDate: vals.dueDate, status: 'Pending', evidence: [], submittedAt: null, approvedAt: null, paidAt: null });
          IRL.audit.log('milestone.create', `${vals.title} for ${app.id}`, app.id);
          m.close(); IRL.toast.ok('Milestone added'); R.refresh({ keepScroll: true });
        } });
      }
      function applicantMsButtons(m) {
        if (!isApplicant || m.status !== 'Pending') return '';
        return UI.btn({ label: 'Submit evidence', icon: 'upload', size: 'sm', variant: 'ghost', onClick: () => PG.modalForm({ title: 'Submit milestone evidence', submitLabel: 'Submit', cols: 1, fields: [{ name: 'documents', label: 'Evidence documents', type: 'files', multiple: true, maxFiles: 6, span: true }], onSubmit: (vals, F2, mm) => {
          S.update('sponsorship_milestones', m.id, { status: 'Submitted', evidence: (m.evidence || []).concat(vals.documents || []), submittedAt: U.nowISO() });
          notifyEval(app, 'Milestone evidence submitted', `${m.title} (${app.id})`);
          mm.close(); IRL.toast.ok('Evidence submitted for approval'); R.refresh({ keepScroll: true });
        } }) }).__raw;
      }
      function evaluatorMsButtons(m) {
        if (!evaluator) return '';
        const out = [];
        if (m.status === 'Submitted') out.push(UI.btn({ label: 'Approve', icon: 'check', size: 'sm', variant: 'soft', onClick: () => { S.update('sponsorship_milestones', m.id, { status: 'Approved', approvedAt: U.nowISO() }); N.push([app.userId], { title: 'Milestone approved', body: `${m.title} (${app.id}) was approved.`, type: 'success', link: '/sponsorship/applications/' + app.id }); notifyEval(app, 'Milestone approved', m.title); IRL.toast.ok('Milestone approved'); R.refresh({ keepScroll: true }); } }).__raw);
        if (m.status === 'Approved') out.push(UI.btn({ label: 'Record disbursement', icon: 'wallet', size: 'sm', onClick: () => PG.modalForm({ title: 'Record disbursement (sandbox)', submitLabel: 'Record', fields: [{ name: 'date', label: 'Date', type: 'date', required: true, value: U.dateInput() }, { name: 'method', label: 'Method', required: true, value: 'Bank transfer (recorded manually)' }, { name: 'reference', label: 'Transfer reference', required: true }, { name: 'note', label: 'Note', span: true }], onSubmit: (vals, F2, mm) => {
          S.update('sponsorship_milestones', m.id, { status: 'Paid', paidAt: U.nowISO() });
          const rec = S.insert('disbursement_records', { __prefix: 'DSR', applicationId: app.id, milestoneId: m.id, amount: m.amount, date: vals.date, method: vals.method, reference: vals.reference, recordedBy: user.id, note: vals.note || 'Sandbox record — no money moved.', sandbox: true });
          const pay = S.insert('payment_transactions', { __prefix: 'PAY', userId: user.id, kind: 'disbursement-tracking', description: `Approved sponsorship disbursement — ${rec.id}, milestone ${m.id}`, amount: m.amount, currency: 'INR', provider: 'sandbox', method: 'Recorded transfer', status: 'Successful', sandbox: true, history: [{ at: U.nowISO(), status: 'Pending', note: 'Recorded for approval' }, { at: U.nowISO(), status: 'Successful', note: 'Disbursement recorded by the sponsor' }], receiptNo: 'RCPT-' + String(S.count('payment_transactions') + 1).padStart(4, '0'), idempotencyKey: 'idem-' + rec.id });
          const inv = S.insert('invoices', { __prefix: 'INV', number: 'SANDBOX-INV-' + String(S.count('invoices') + 1).padStart(4, '0'), transactionId: pay.id, userId: user.id, currency: 'INR', status: 'Recorded', sandbox: true, issuedAt: U.nowISO(), billTo: { name: (PG.org(sp.sponsorId) || {}).name || '', email: user.email, address: '', gstin: '' }, items: [{ description: `Approved sponsorship disbursement recorded — milestone ${m.id}`, amount: m.amount }], amount: m.amount, notes: 'Sandbox invoice — not a tax invoice.' });
          S.update('payment_transactions', pay.id, { invoiceId: inv.id });
          N.push([app.userId], { title: 'Disbursement recorded', body: `${m.title} — ${PG.inr(m.amount)} recorded (sandbox).`, type: 'success', link: '/payments' });
          IRL.audit.log('disbursement.record', `${rec.id} for ${app.id} (${PG.inr(m.amount)})`, app.id);
          mm.close(); IRL.toast.ok('Disbursement recorded (sandbox)'); R.refresh({ keepScroll: true });
        } }) }).__raw);
        return out.join('');
      }
      function addReport() {
        PG.modalForm({ title: 'Add progress report', submitLabel: 'Add report', fields: [
          { name: 'type', label: 'Type', type: 'select', required: true, options: [{ value: 'utilization', label: 'Utilization report' }, { value: 'impact', label: 'Impact report' }] },
          { name: 'title', label: 'Title', required: true, maxLength: 120 },
          { name: 'period', label: 'Period', required: true, placeholder: 'e.g. Month 2' },
          { name: 'text', label: 'Report text', type: 'textarea', required: true, minLength: 30, rows: 5, span: true },
        ], onSubmit: (vals, F2, m) => {
          const reports = (app.reports || []).concat([{ id: 'RPT-' + U.randomHex(4).toUpperCase(), type: vals.type, title: vals.title, period: vals.period, text: vals.text, submittedAt: U.nowISO(), status: 'Submitted' }]);
          S.update('sponsorship_applications', app.id, { reports });
          notifyEval(app, 'Progress report submitted', `${vals.title} (${app.id})`);
          m.close(); IRL.toast.ok('Report added'); R.refresh({ keepScroll: true });
        } });
      }
      const root = PG.node(h`<div class="stack">${UI.pageHead({ title: `Application ${app.id}`, sub: sp.title || '', kicker: UI.statusPill(app.status), icon: 'hand-coins', crumbs: [{ label: 'Sponsorship', href: '/sponsorship' }], actions: UI.btn({ label: 'Back', variant: 'ghost', size: 'sm', href: '/sponsorship' }).__raw })}<div class="split"><div class="stack">${raw(main.map(PG.str).join(''))}</div><aside class="stack aside">${raw(aside.map(PG.str).join(''))}</aside></div></div>`);
      PG.lazy(root);
      return root;
    },
  });

  /* ---------- sponsor console: publish opportunities ---------- */
  R.add({
    path: '/sponsorship/manage', access: 'user', perm: 'sponsorship.create', forbiddenHint: 'Sponsorship opportunities are published by sponsor and organization representatives.', title: 'Manage sponsorship', skeleton: 3,
    render: ({ user }) => {
      const orgs = spOrgs(user);
      if (!orgs.length) return PG.gone('No organization to manage', 'Sponsorship publishing belongs to verified sponsor organizations.');
      const mine = S.filter('sponsorships', (s) => !s.deletedAt && orgs.some((o) => o.id === s.sponsorId)).sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
      const table = UI.table({ minWidth: 700, caption: 'My opportunities', empty: 'No opportunities published yet.', columns: [
        { label: 'Opportunity', render: (s) => h`<a href="${R.href('/sponsorship/opportunities/' + s.id)}"><b>${s.title}</b></a><div class="small muted">${s.id} · ${s.type}</div>` },
        { label: 'Amount', render: (s) => s.amountText || PG.inr(s.amount) },
        { label: 'Deadline', render: (s) => U.fmtDate(s.deadline) },
        { label: 'Status', render: (s) => UI.statusPill(s.status) },
        { label: 'Applications', render: (s) => String(S.count('sponsorship_applications', (a) => a.sponsorshipId === s.id)) },
        { label: '', render: (s) => raw(UI.btn({ label: 'Edit', icon: 'pencil', size: 'sm', variant: 'ghost', onClick: () => editSp(s) }).__raw) },
      ], rows: mine });
      const queue = S.filter('sponsorship_applications', (a) => canEvaluate(user, a) && ['Submitted', 'Under Review', 'Additional Information Required', 'Agreement Pending'].includes(a.status));
      const root = PG.node(h`<div class="stack">${UI.pageHead({ title: 'Manage sponsorship', sub: 'Publish opportunities across the nine IRL support types and work the application queue.', icon: 'hand-coins', crumbs: [{ label: 'Sponsorship', href: '/sponsorship' }, { label: 'Manage' }], actions: UI.btn({ label: 'New opportunity', icon: 'circle-plus', size: 'sm', onClick: () => editSp(null) }).__raw })}<div class="chip-row scroll">${raw(orgs.map((o) => `<span class="chip chip-static" style="--cat-accent:var(--accent)">${U.esc(o.name)}</span>`).join(''))}</div>${table}${queue.length ? UI.card({ title: 'Applications needing a decision', icon: 'list-checks', body: raw(h`<div class="list">${raw(queue.map((a) => UI.listRow({ icon: 'hand-coins', title: a.id, sub: `${(S.get('sponsorships', a.sponsorshipId) || {}).title || ''} · ${PG.userName(a.userId)} · ${a.status}`, href: '/sponsorship/applications/' + a.id })).join(''))}</div>`) }) : ''}</div>`);
      PG.lazy(root);
      function editSp(s) {
        PG.modalForm({ title: s ? 'Edit opportunity' : 'Publish an opportunity', submitLabel: s ? 'Save' : 'Publish', wide: true, fields: [
          { name: 'title', label: 'Title', required: true, maxLength: 140, span: true },
          { name: 'type', label: 'Support type', type: 'select', required: true, options: PG.SP_TYPES.map((t) => ({ value: t, label: t })) },
          { name: 'sponsorId', label: 'Sponsoring organization', type: 'select', required: true, options: orgs.map((o) => ({ value: o.id, label: o.name })) },
          { name: 'amount', label: 'Amount (₹, 0 for in-kind)', type: 'number', min: 0 },
          { name: 'amountText', label: 'Amount text (overrides the number)', placeholder: 'e.g. In-kind: staff time and equipment' },
          { name: 'category', label: 'Problem category', type: 'select', options: PG.catOptions() },
          { name: 'deadline', label: 'Application deadline', type: 'date', required: true },
          { name: 'eligibility', label: 'Eligibility (one per line)', type: 'textarea', rows: 3, span: true },
          { name: 'description', label: 'Description', type: 'textarea', required: true, minLength: 40, rows: 4, span: true },
        ], values: s ? Object.assign({}, s, { eligibility: (s.eligibility || []).join('\n') }) : {}, onSubmit: (vals, F2, m) => {
          const payload = { title: vals.title, type: vals.type, sponsorId: vals.sponsorId, amount: Number(vals.amount || 0), amountText: vals.amountText, category: vals.category || 'other', deadline: vals.deadline, eligibility: String(vals.eligibility || '').split('\n').map((x) => x.trim()).filter(Boolean), description: vals.description, demo: false };
          let row;
          if (s) row = S.update('sponsorships', s.id, payload);
          else row = S.insert('sponsorships', Object.assign(payload, { __prefix: 'SPN', status: 'Active', tags: [] }));
          IRL.audit.log('sponsorship.publish', `${row.id} ${row.title}`, row.id);
          m.close(); IRL.toast.ok(s ? 'Opportunity saved' : 'Opportunity published'); R.refresh({ keepScroll: true });
        } });
      }
      return root;
    },
  });
})();
