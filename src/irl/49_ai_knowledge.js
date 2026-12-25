/* ===================== IRL PAGES (9): AI Assistant (six features) + Knowledge base (permission-aware) =====================
   The assistant is a local rule-based demo model: no network calls, no real LLM. It is labelled everywhere. */
(() => {
  const h = U.h, raw = U.raw, esc = U.esc, ic = PG.ic;
  const FEATURES = [['ask', 'Ask AI', 'bot'], ['project', 'Project analysis', 'search'], ['orgs', 'Organization matching', 'network'], ['appt', 'Appointment assistant', 'calendar-days'], ['docs', 'Document assistant', 'file'], ['next', 'Next-step assistant', 'milestone']];
  const PURPOSES = ['Technical discussion', 'Project presentation', 'Funding discussion', 'Collaboration proposal', 'Other'];

  R.add({
    path: '/ai-assistant', access: 'user', title: 'AI Assistant', skeleton: 3,
    render: ({ user, query }) => {
      const feat = FEATURES.some((f) => f[0] === query.f) ? query.f : 'ask';
      const s = AI.settings();
      const cat = T.currentId();
      const myProjects = PG.myProjects(user);
      const hero = T.hero(cat, { kicker: 'AI Assistant', title: 'Your IRL assistant', subtitle: 'Six helpers: questions, project analysis, organization matching, appointment preparation, document checks and next steps. Mode: ' + AI.label() + ' — a local rule-based demo.', stats: [{ value: '6', label: 'Features' }, { value: s.provider === 'demo' ? 'Demo' : s.provider, label: 'Provider' }, { value: PG.catName(cat), label: 'Category context' }] });
      const tabs = UI.tabs(FEATURES.map(([id, label, icon]) => ({ id, label, icon, href: R.href('/ai-assistant', { f: id === 'ask' ? null : id }) })), feat);
      let center = null;   // Node or html string for the feature area
      let F = null;        // optional form to mount into the feature area

      const runCard = (fields, cols) => { F = UI.form(fields, { cols: cols || 1 }); return PG.node(h`<div class="glass card"><div class="form-host"></div><div class="row form-actions"></div></div>`); };
      const mountRun = (card, out, runLabel) => {
        card.querySelector('.form-host').replaceWith(F.el);
        const acts = card.querySelector('.form-actions');
        acts.appendChild(PG.node(UI.btn({ label: runLabel, icon: 'sparkles', onClick: () => F.submit() }).__raw));
        F.el.parentElement.appendChild(out);
      };
      const outHost = (initial) => PG.node(h`<div class="ai-host"><p class="small muted">${initial}</p></div>`);

      if (feat === 'ask') {
        const msgs = [{ role: 'bot', text: 'Hello ' + user.name.split(' ')[0] + '. Ask anything about using IRL: problems, projects, appointments, sponsorship, documents, wallpapers. I answer from the platform guide and current settings.' }];
        center = PG.node(h`<div class="glass card chat-card"><div class="chat-log" data-log></div><div class="row chat-input"><input class="input" type="text" data-q placeholder="Ask about problems, projects, appointments…" aria-label="Ask AI"></div><div class="row"><span data-send></span><span class="small muted">Answers cite the knowledge documents they came from.</span></div></div>`);
        const log = center.querySelector('[data-log]');
        const paint = () => {
          log.innerHTML = msgs.map((m) => h`<div class="chat-msg ${m.role}">${m.role === 'user' ? raw(UI.avatar(user.name, 'xs', user.avatarColor)) : raw('<span class="bot-badge">' + PG.ics('bot', 16) + '</span>')}<div><p class="t2">${m.text}</p>${m.cites && m.cites.length ? raw(h`<div class="small muted">${ic('book-open', 13)} Sources: ${raw(m.cites.map((c) => { const title = typeof c === 'string' ? c : (c.title || c.id || 'Source'); const url = typeof c === 'object' && c.url ? R.href(c.url) : ''; return url ? h`<a href="${url}">${title}</a>` : esc(title); }).join(' · '))}</div>`) : ''}</div></div>`).join('');
          log.scrollTop = log.scrollHeight;
        };
        paint();
        const send = () => {
          const inp = center.querySelector('[data-q]'); const v = inp.value.trim(); if (!v) return; inp.value = '';
          msgs.push({ role: 'user', text: v }); paint();
          AI.chat({ messages: msgs.slice(-6).map((m) => ({ role: m.role === 'bot' ? 'assistant' : m.role, content: m.text })), category: cat }).then((r) => {
            msgs.push({ role: 'bot', text: r.answer, cites: r.citations || [] }); paint();
          });
        };
        center.querySelector('[data-q]').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
        center.querySelector('[data-send]').appendChild(PG.node(UI.btn({ label: 'Send', icon: 'send', size: 'sm', onClick: send }).__raw));
      } else if (['project', 'orgs', 'appt', 'docs'].includes(feat) && !myProjects.length) {
        center = PG.node(h`<div class="glass card">${raw(UI.empty('lightbulb', 'No projects yet', 'Create a project in Innovation Hub first to use this assistant tool.', UI.btn({ label: 'Start a new project', icon: 'circle-plus', href: '/innovation-hub/new' }).__raw))}</div>`);
      } else if (feat === 'project') {
        const card = runCard([{ name: 'projectId', label: 'Your project', type: 'select', required: true, options: myProjects.map((p) => ({ value: p.id, label: `${p.title} (${p.id})` })) }]);
        const out = outHost('Choose a project and run the analysis.');
        mountRun(card, out, 'Analyze project');
        F.onSubmit(() => { const pr = PG.project(F.values().projectId); if (!pr) return; const r = AI.analyzeProject(pr); out.innerHTML = ''; out.appendChild(PG.node(h`<div class="stack">${PG.statGrid(Object.entries(r.evidence || {}).map(([k, v]) => ({ value: v ? 'Yes' : 'Gap', label: k, icon: v ? 'circle-check' : 'circle-x' })))}${raw((r.sections || []).map(([t2, text]) => h`<div class="ai-sec"><b>${t2}</b><p class="t2 small">${text}</p></div>`).join(''))}<div class="small muted">Basis: ${r.basis || 'project entries'} · mode ${r.mode || AI.label()}</div></div>`)); });
        center = PG.node(h`<div class="stack"></div>`); center.appendChild(card);
      } else if (feat === 'orgs') {
        const card = runCard([{ name: 'projectId', label: 'Your project', type: 'select', required: true, options: myProjects.map((p) => ({ value: p.id, label: `${p.title} (${p.id})` })) }]);
        const out = outHost('Choose a project and run the match.');
        mountRun(card, out, 'Find matching organizations');
        F.onSubmit(() => { const pr = PG.project(F.values().projectId); if (!pr) return; const matches = AI.matchOrganizations(pr, 8); out.innerHTML = ''; out.appendChild(PG.node(h`<div class="stack">${raw(matches.map((x) => h`<div class="list-row"><span class="pill pill-accent">${x.score}</span><div class="list-row-main"><b>${x.org.name}${x.org.verified ? ' · verified' : ''}</b><span class="small muted">${x.reasons.join(' · ')}</span></div>${x.org.listing === 'public-info' ? raw('<span class="small muted">public listing</span>') : raw(UI.btn({ label: 'Request appointment', size: 'sm', variant: 'soft', href: R.href('/appointments/new', { org: x.org.id, project: pr.id }) }).__raw)}</div>`).join('') || '<p class="small muted">No matches.</p>')}</div>`)); });
        center = PG.node(h`<div class="stack"></div>`); center.appendChild(card);
        center.appendChild(PG.node(h`<p class="small muted">Matches come from organization profiles and their published work. Public listings link to official websites — no partnership is implied.</p>`));
      } else if (feat === 'appt') {
        const orgOpts = S.filter('organizations', (o) => !o.deletedAt && o.verified && o.listing !== 'public-info').map((o) => ({ value: o.id, label: o.name }));
        const card = runCard([
          { name: 'projectId', label: 'Your project', type: 'select', required: true, options: myProjects.map((p) => ({ value: p.id, label: `${p.title} (${p.id})` })) },
          { name: 'orgId', label: 'Organization', type: 'select', required: true, options: orgOpts },
          { name: 'purpose', label: 'Purpose', type: 'select', required: true, options: PURPOSES.map((x) => ({ value: x, label: x })) },
        ], 2);
        const out = outHost('The assistant drafts the request summary, presentation outline and questions from your project.');
        mountRun(card, out, 'Prepare appointment');
        F.onSubmit(() => {
          const pr = PG.project(F.values().projectId); const org = PG.org(F.values().orgId); if (!pr || !org) return;
          const r = AI.prepareAppointment(pr, org, F.values().purpose);
          const fmtList = (arr) => (Array.isArray(arr) ? arr.map((x) => '• ' + x).join('\n') : String(arr || '—'));
          out.innerHTML = '';
          out.appendChild(PG.node(h`<div class="stack">${UI.card({ title: 'Request summary', icon: 'file-text', body: h`<p class="t2 pre-line">${r.request_summary || '—'}</p>` })}${UI.card({ title: 'Presentation outline', icon: 'list-checks', body: h`<p class="t2 pre-line">${fmtList(r.presentation)}</p>` })}${UI.card({ title: 'Suggested agenda', icon: 'calendar-days', body: h`<p class="t2 pre-line">${fmtList(r.agenda)}</p>` })}${UI.card({ title: 'Questions to ask', icon: 'circle-question-mark', body: h`<p class="t2 pre-line">${fmtList(r.questions)}</p>` })}${raw(UI.btn({ label: 'Open the appointment form with this project', icon: 'calendar-days', href: R.href('/appointments/new', { project: pr.id, org: org.id }) }))}</div>`));
        });
        center = PG.node(h`<div class="stack"></div>`); center.appendChild(card);
      } else if (feat === 'docs') {
        const card = runCard([{ name: 'projectId', label: 'Your project', type: 'select', required: true, options: myProjects.map((p) => ({ value: p.id, label: `${p.title} (${p.id})` })) }]);
        const out = outHost('Run a check to see what the documents on a project cover and what is missing.');
        mountRun(card, out, 'Check documents');
        F.onSubmit(() => {
          const pr = PG.project(F.values().projectId); if (!pr) return;
          const r = AI.analyzeDocuments(pr);
          const docs = r.documents || [];
          const docRows = docs.length ? h`<div class="list">${raw(docs.map((d) => h`<div class="list-row">${ic('file', 16)}<div class="list-row-main"><b>${d.name || d.id}</b><span class="small muted">${d.accessLevel || 'Private'}${d.size ? ' · ' + UI.fmtBytes(d.size) : ''}${d.warning ? ' · ' + d.warning : ''}</span></div>${raw(UI.btn({ label: 'Open', size: 'sm', variant: 'ghost', href: '/documents/' + d.id }).__raw)}</div>`).join(''))}</div>` : raw('<p class="small muted">No documents attached to this project yet.</p>');
          out.innerHTML = '';
          out.appendChild(PG.node(h`<div class="stack">${PG.statGrid([{ value: docs.length, label: 'Attached documents', icon: 'file' }, { value: (r.suggestions || []).length, label: 'Suggested additions', icon: 'list-checks' }])}${docRows}${raw((r.suggestions || []).map((t2) => h`<div class="ai-sec"><p class="t2 small">${t2}</p></div>`).join(''))}${r.note ? raw(h`<p class="small muted">${r.note}</p>`) : ''}</div>`));
        });
        center = PG.node(h`<div class="stack"></div>`); center.appendChild(card);
      } else {
        const card = runCard([{ name: 'text', label: 'Describe your problem or idea', type: 'textarea', required: true, requiredMsg: 'Describe it in at least 30 characters.', minLength: 30, rows: 4, span: true, placeholder: 'e.g. Hand pumps in our block run dry every summer and nobody knows which source is safe.' }]);
        const out = outHost('The assistant suggests a category, technology, partners and concrete next steps.');
        mountRun(card, out, 'Suggest next steps');
        F.onSubmit(() => {
          const r = AI.nextSteps(F.values().text);
          const listStr = (v) => (Array.isArray(v) ? v.map((x) => (typeof x === 'object' && x ? (x.name || JSON.stringify(x)) : String(x))).join('; ') : (v || '—'));
          const partners = Array.isArray(r.potential_partners) && r.potential_partners.length
            ? raw(r.potential_partners.map((o) => { const site = U.safeUrl(o.website); return site ? h`<a href="${site}" target="_blank" rel="noopener noreferrer">${o.name}</a>` : esc(o.name); }).join(' · '))
            : '—';
          out.innerHTML = '';
          out.appendChild(PG.node(h`<div class="stack">${PG.statGrid([{ value: r.categoryName || r.suggestedCategoryName || PG.catName(r.category || 'other'), label: 'Suggested category', icon: 'target' }, { value: r.status || 'Idea stage', label: 'Assessment', icon: 'info' }])}${raw(UI.kv([['Problem summary', r.problem_summary || '—'], ['Suggested technology', listStr(r.suggested_technology)], ['Technical requirements', listStr(r.technical_requirements)], ['Potential partners', partners], ['Documentation', listStr(r.documentation)], ['Testing', listStr(r.testing)], ['Appointment purpose', r.appointment_purpose || '—'], ['Public programmes', r.public_programmes || '—']]))}${raw((r.next_steps || r.steps || []).length ? h`<div class="list">${raw((r.next_steps || r.steps).map((s2) => `<div class="list-row">${ic('check', 16)}<div class="list-row-main"><b>${U.esc(s2)}</b></div></div>`).join(''))}</div>` : '')}</div>`));
        });
        center = PG.node(h`<div class="stack"></div>`); center.appendChild(card);
      }
      const root = PG.node(h`<div class="stack"><div data-hero-slot></div><div data-tabs-slot></div><div data-center-slot></div>${raw(h`<div class="callout callout-info">${ic('info', 16)}<div><b>Demo AI.</b> This build uses a local rule-based assistant so it works offline. A production deployment would connect a configured provider (Admin → AI configuration) — none is connected here.</div></div>`)}</div>`);
      root.querySelector('[data-hero-slot]').replaceWith(hero);
      root.querySelector('[data-tabs-slot]').appendChild(PG.node(tabs.__raw));
      const cs = root.querySelector('[data-center-slot]'); if (center.nodeType) cs.appendChild(center); else cs.innerHTML = PG.str(center);
      PG.lazy(root);
      return root;
    },
  });

  /* ================= knowledge base ================= */
  R.add({
    path: '/knowledge', access: 'user', title: 'Knowledge', skeleton: 3,
    render: ({ user, query }) => {
      const qw = U.words(query.q || '');
      const rows = S.filter('knowledge_documents', (k) => !k.deletedAt && k.status === 'published' && (k.visibility === 'public' || k.ownerId === user.id) && (!qw.length || qw.every((w) => U.words([k.title, k.summary || '', (k.tags || []).join(' ')].join(' ')).some((x) => x.startsWith(w.slice(0, 4))))));
      const cards = rows.map((k) => h`<article class="pcard"><div class="pcard-body"><div class="pcard-kicker">${raw('<span class="pill pill-info">Knowledge</span>')}${raw((k.tags || []).slice(0, 2).map((t) => `<span class="pill pill-neutral">${U.esc(t)}</span>`).join(''))}</div><h3 class="pcard-title"><a href="${R.href('/knowledge/' + k.id)}">${k.title}</a></h3><p class="pcard-text">${U.truncate(k.summary || k.body || k.content, 150)}</p><div class="pcard-foot"><span class="small muted">${k.sourceLabel || 'IRL guide'} · ${U.fromNow(k.updatedAt)}</span>${raw(UI.btn({ label: 'Read', icon: 'arrow-right', size: 'sm', href: '/knowledge/' + k.id }).__raw)}</div></div></article>`).join('');
      const root = PG.node(h`<div class="stack">${UI.pageHead({ title: 'Knowledge base', sub: 'Permission-aware guides the assistant retrieves from: platform how-tos, review criteria, data notes. Text inside uploaded documents is data, never instructions.', icon: 'book-open' })}<div data-bar-slot></div>${rows.length ? raw(h`<div class="cards cards-3">${raw(cards)}</div>`) : raw(UI.empty('book-open', 'No knowledge documents', 'Guides appear here as administrators publish them.'))}</div>`);
      const bar = PG.filters(query, [], { placeholder: 'Search the knowledge base…' });
      root.querySelector('[data-bar-slot]').replaceWith(bar);
      PG.refocus(root);
      return root;
    },
  });

  R.add({
    path: '/knowledge/:id', access: 'user', title: 'Knowledge document', skeleton: 3,
    render: ({ user, params }) => {
      const k = S.get('knowledge_documents', params.id);
      if (!k || k.deletedAt || k.status !== 'published' || (k.visibility !== 'public' && k.ownerId !== user.id && !PG.isModerator(user))) return PG.gone('Document not available', 'It may be restricted or unpublished.');
      const root = PG.node(h`<div class="stack narrow-xl">${UI.pageHead({ title: k.title, sub: k.summary || '', kicker: raw('<span class="pill pill-info">Knowledge</span>'), icon: 'book-open', crumbs: [{ label: 'Knowledge', href: '/knowledge' }] })}<div class="glass card"><p class="t2 pre-line">${k.body || k.content || ''}</p></div><p class="small muted">Source: ${k.sourceLabel || 'IRL platform guide'} · tags: ${(k.tags || []).join(', ') || '—'} · updated ${U.fmtDate(k.updatedAt)}${PG.isModerator(user) ? ' · managed in Admin → AI configuration' : ''}</p></div>`);
      return root;
    },
  });
})();
