/* ===================== IRL PAGES (5): Organizations directory, profile, representative console ===================== */
(() => {
  const h = U.h, raw = U.raw, esc = U.esc, ic = PG.ic, ics = PG.ics;
  const orgsAll = () => S.filter('organizations', (o) => !o.deletedAt).sort((a, b) => a.name.localeCompare(b.name));
  const repsOf = (orgId) => S.filter('org_members', (m) => m.orgId === orgId);
  const userCanManage = (user, org) => !!user && org.listing !== 'public-info' && (user.roles.includes('admin') || org.ownerId === user.id || repsOf(org.id).some((m) => m.userId === user.id && m.role === 'manager'));
  const myManageable = (user) => orgsAll().filter((o) => userCanManage(user, o));

  /* ================= directory ================= */
  R.add({
    path: '/organizations', access: 'public', layout: (u) => (u ? 'app' : 'public'), title: 'Organizations', skeleton: 3,
    render: ({ user, query }) => {
      const cat = T.currentId(), t = T.get(cat);
      const group = PG.ORG_GROUPS.includes(query.group) ? query.group : '';
      const qw = U.words(query.q || '');
      let rows = orgsAll().filter((o) => (!group || PG.orgGroup(o) === group) && (!query.cat || (o.categories || []).includes(query.cat)) && (!query.verified || o.verified) && (!qw.length || qw.every((w) => U.words([o.name, o.description, o.type, (o.areas || []).join(' ')].join(' ')).some((x) => x.startsWith(w.slice(0, 4))))));
      const pg = PG.paged(rows, query, { size: 12 });
      const hero = T.hero(cat, { kicker: 'Government & Organization Association', title: 'Organization directory', subtitle: 'Ten types of organizations: departments, public sector bodies, companies, research institutions, universities, NGOs, experts, investors, sponsors and incubators. Real public bodies are listed with published information only — they are research references, not IRL partners.', stats: [{ value: U.num(orgsAll().filter((o) => o.verified).length), label: 'Verified profiles' }, { value: U.num(orgsAll().filter((o) => o.listing === 'public-info').length), label: 'Public listings' }, { value: U.num(PG.ORG_GROUPS.length), label: 'Organization types' }] });
      const strip = PG.node(h`<div class="cat-strip" role="group" aria-label="Problem category"></div>`);
      const pick = (id) => R.setQuery({ cat: query.cat === id ? null : id, page: null }, { replace: true });
      strip.append(T.tile('default', { count: orgsAll().length, selected: !query.cat, onSelect: () => pick(null) }));
      T.categories().forEach((c) => strip.append(T.tile(c.id, { count: orgsAll().filter((o) => (o.categories || []).includes(c.id)).length, selected: query.cat === c.id, onSelect: () => pick(c.id) })));
      const groupTabs = [''].concat(PG.ORG_GROUPS).map((g) => ({ id: g || 'all', label: g || 'All types', href: R.href('/organizations', { group: g || null, q: query.q || null, cat: query.cat || null, verified: query.verified || null }) }));
      const bar = PG.filters(query, [{ key: 'verified', label: 'Verification', options: [{ value: '1', label: 'Verified only' }] }], { placeholder: 'Search organizations…', actions: '' });
      const cards = pg.slice.map((o) => {
        const pub = o.listing === 'public-info';
        return h`<article class="pcard"><div class="pcard-body"><div class="pcard-kicker">${o.verified ? raw('<span class="pill pill-verified">' + ics('badge-check', 13) + ' Verified</span>') : raw('<span class="pill pill-neutral">Not verified</span>')}${pub ? raw('<span class="pill pill-info">Public listing</span>') : ''}${o.demo ? raw('<span class="badge b-demo">Demo</span>') : ''}</div><h3 class="pcard-title"><a href="${R.href('/organizations/' + o.id)}">${o.name}</a></h3><div class="pcard-meta small muted">${ic(PG.orgGroup(o) === 'Universities' ? 'graduation-cap' : PG.orgGroup(o) === 'Sponsors' || PG.orgGroup(o) === 'Investors' ? 'hand-coins' : 'building', 14)}<span>${PG.orgGroup(o)}${o.ministry ? ' · ' + o.ministry : ''}</span></div><p class="pcard-text">${U.truncate(o.description, 150)}</p><div class="pcard-foot"><span class="small muted">${o.city || ''}${o.state ? ', ' + o.state : ''}</span>${raw(UI.btn({ label: pub ? 'Public info' : 'View profile', icon: 'arrow-right', size: 'sm', href: '/organizations/' + o.id }).__raw)}</div></div></article>`;
      }).join('');
      const grid = pg.slice.length ? raw(h`<div class="cards cards-3">${raw(cards)}</div>`) : raw(UI.empty('building', 'No organizations match', 'Try another type or clear the filters.', UI.btn({ label: 'Clear filters', variant: 'ghost', onClick: () => R.setQuery({ group: null, q: null, cat: null, verified: null, page: null }, { replace: true }) }).__raw));
      const root = PG.node(h`<div class="stack"><div data-hero-slot></div><div data-strip-slot></div>${raw(UI.tabs(groupTabs, group || 'all'))}<div data-bar-slot></div>${pg.total ? raw(h`<div class="small muted">Showing ${pg.from}–${pg.to} of ${U.num(pg.total)}</div>`) : ''}${grid}${PG.pager(pg)}${raw(h`<div class="callout callout-warn">${ic('shield-alert', 16)}<div>IRL lists real public bodies using reliable public information only. No appointment, endorsement or partnership is implied, and appointments through IRL are possible only with organizations that have a verified IRL profile.</div></div>`)}</div>`);
      root.querySelector('[data-hero-slot]').replaceWith(hero);
      root.querySelector('[data-strip-slot]').replaceWith(strip);
      root.querySelector('[data-bar-slot]').replaceWith(bar);
      PG.lazy(root); PG.refocus(root);
      return root;
    },
  });

  /* ================= representative console (registered before /organizations/:id!) ================= */
  R.add({
    path: '/organizations/manage', access: 'user', perm: 'org.manage', forbiddenHint: 'Organization profiles are managed by their representatives (org manager accounts).', title: 'Manage organization', skeleton: 3,
    render: ({ user, query }) => {
      const mine = myManageable(user);
      if (!mine.length) return PG.gone('No organization to manage', 'Your account is not a representative of an organization yet. Organizations are created when an organization category account registers, or by an administrator.');
      const orgId = mine.some((o) => o.id === query.org) ? query.org : mine[0].id;
      const o = S.get('organizations', orgId);
      const switcher = mine.length > 1 ? raw(h`<div class="chip-row">${raw(mine.map((m) => `<a class="chip${m.id === orgId ? ' on' : ''}" href="${R.href('/organizations/manage', { org: m.id })}">${U.esc(m.name)}</a>`).join(''))}</div>`) : '';
      const F = UI.form([
        { name: 'name', label: 'Organization name', required: true, maxLength: 120 },
        { name: 'type', label: 'Organization type', type: 'select', required: true, options: ['Government department', 'Public sector organization', 'Private company', 'Research institution', 'University', 'NGO', 'Industry expert', 'Investor', 'Sponsor', 'Incubator'].map((x) => ({ value: x, label: x })) },
        { name: 'city', label: 'City' }, { name: 'state', label: 'State / UT', type: 'select', options: PG.stateOptions() },
        { name: 'description', label: 'Description', type: 'textarea', required: true, minLength: 40, rows: 4, span: true },
        { name: 'areas', label: 'Areas of work (one per line)', type: 'textarea', rows: 3, span: true },
        { name: 'categories', label: 'Problem categories', type: 'multiselect', options: PG.catOptions(), span: true },
        { name: 'programs', label: 'Current programmes (one per line)', type: 'textarea', rows: 3, span: true },
        { name: 'innovationRequirements', label: 'Innovation requirements', type: 'textarea', rows: 3, span: true },
        { name: 'applicationChannels', label: 'Application channels (one per line)', type: 'textarea', rows: 2, span: true },
        { name: 'sponsorshipPrograms', label: 'Sponsorship programmes (one per line)', type: 'textarea', rows: 2, span: true },
        { name: 'collaboration', label: 'Collaboration opportunities (one per line)', type: 'textarea', rows: 2, span: true },
        { name: 'appointmentAvailability', label: 'Appointment availability shown on the profile', type: 'text', span: true },
      ], { values: Object.assign({}, o, { areas: (o.areas || []).join('\n'), programs: (o.programs || []).join('\n'), applicationChannels: (o.applicationChannels || []).join('\n'), sponsorshipPrograms: (o.sponsorshipPrograms || []).join('\n'), collaboration: (o.collaboration || []).join('\n') }), cols: 2 });
      const repRows = repsOf(orgId);
      const repTable = UI.table({ minWidth: 560, caption: 'Representatives', empty: 'No representatives recorded.', columns: [
        { label: 'Member', render: (m) => h`<b>${PG.userName(m.userId)}</b><div class="small muted">${m.title || m.role}</div>` },
        { label: 'Appointments', render: (m) => (m.canAppointments ? UI.statusPill('Approved', 'Can review') : UI.statusPill('Draft', 'No access')) },
        { label: 'Sponsorship', render: (m) => (m.canSponsorship ? UI.statusPill('Approved', 'Can manage') : UI.statusPill('Draft', 'No access')) },
      ], rows: repRows });
      const verif = S.filter('org_verifications', (v) => v.orgId === orgId).sort((a, b) => (a.submittedAt < b.submittedAt ? 1 : -1))[0];
      const root = PG.node(h`<div class="stack">
        ${UI.pageHead({ title: 'Manage organization', sub: 'Representatives keep the profile accurate, manage co-representatives and request verification. Changes are recorded in the audit log.', icon: 'building', crumbs: [{ label: 'Organizations', href: '/organizations' }, { label: 'Manage' }], actions: UI.btn({ label: 'View public profile', variant: 'ghost', size: 'sm', href: '/organizations/' + orgId }).__raw })}
        ${switcher}
        <div class="split"><div class="stack">
          <div class="glass card"><div class="form-host"></div><div class="row form-actions"></div></div>
          ${UI.card({ title: 'Representatives', icon: 'users', sub: 'Co-representatives can review appointments and sponsorship applications when given access.', actions: UI.btn({ label: 'Add representative', icon: 'user-plus', size: 'sm', variant: 'soft', onClick: () => addRep() }).__raw, body: repTable })}
          ${UI.card({ title: 'Verification', icon: 'shield-check', body: h`<div class="stack"><p class="small">Status: <b>${o.verificationStatus || 'Not requested'}</b>${verif ? ` · last request ${U.fmtDate(verif.submittedAt)} (${verif.status})` : ''}. Verification confirms the organization is real and the representatives are authorized. IRL administrators review requests.</p>${raw(UI.btn({ label: 'Submit verification request', icon: 'badge-check', onClick: submitVerification, disabled: o.verified }))}</div>` })}
        </div><aside class="stack aside">
          ${UI.card({ title: 'Profile status', icon: 'info', body: UI.kv([['Organization ID', orgId], ['Verified', o.verified ? 'Yes' : 'No'], ['Demo sample', o.demo ? 'Yes' : 'No'], ['Representatives', String(repRows.length)], ['Open sponsorships', String(S.count('sponsorships', (s) => s.sponsorId === orgId && s.status === 'Active'))]]) })}
          ${UI.card({ title: 'House rules', icon: 'shield-alert', body: h`<ul class="check-list"><li>${ic('check', 14)}<span>Only publish information you are authorized to publish.</span></li><li>${ic('check', 14)}<span>Public listings of real bodies cannot be claimed from here.</span></li><li>${ic('check', 14)}<span>Appointments arrive only through the Appointment Center.</span></li><li>${ic('check', 14)}<span>Nothing is auto-approved — verification and decisions are made by people.</span></li></ul>` })}
        </aside></div>
      </div>`);
      root.querySelector('.form-host').replaceWith(F.el);
      const acts = root.querySelector('.form-actions');
      acts.append(PG.node(UI.btn({ label: 'Save profile', icon: 'check', onClick: () => F.submit() }).__raw), PG.node(UI.btn({ label: 'Cancel', variant: 'ghost', href: '/organizations/' + orgId }).__raw));
      const lines = (v) => String(v || '').split('\n').map((x) => x.trim()).filter(Boolean);
      F.onSubmit((vals) => {
        S.update('organizations', orgId, { name: vals.name, type: vals.type, city: vals.city, state: vals.state, description: vals.description, areas: lines(vals.areas), categories: vals.categories || [], programs: lines(vals.programs), innovationRequirements: vals.innovationRequirements, applicationChannels: lines(vals.applicationChannels), sponsorshipPrograms: lines(vals.sponsorshipPrograms), collaboration: lines(vals.collaboration), appointmentAvailability: vals.appointmentAvailability });
        IRL.audit.log('org.update', `Profile updated for ${o.name}`, orgId);
        IRL.toast.ok('Profile saved'); R.refresh({ keepScroll: true });
      });
      function addRep() {
        const users = S.filter('users', (u) => u.status === 'active' && !repsOf(orgId).some((m) => m.userId === u.id) && u.id !== user.id).map((u) => ({ value: u.id, label: `${u.name} (${u.email})` }));
        if (!users.length) { IRL.toast('No eligible member found — representatives must have an IRL account.'); return; }
        PG.modalForm({
          title: 'Add representative', submitLabel: 'Add representative', cols: 1,
          fields: [
            { name: 'userId', label: 'IRL member', type: 'select', required: true, options: users },
            { name: 'title', label: 'Designation', placeholder: 'e.g. Programme officer' },
            { name: 'role', label: 'Role', type: 'select', required: true, options: [{ value: 'manager', label: 'Manager' }, { value: 'coordinator', label: 'Coordinator' }] },
            { name: 'canAppointments', type: 'checkbox', label: 'Can review appointment requests' },
            { name: 'canSponsorship', type: 'checkbox', label: 'Can manage sponsorship applications' },
          ],
          onSubmit: (vals, F2, m) => {
            S.insert('org_members', { __prefix: 'MEM', orgId, userId: vals.userId, role: vals.role, title: vals.title, canAppointments: !!vals.canAppointments, canSponsorship: !!vals.canSponsorship, at: U.nowISO() });
            const repUser = S.get('users', vals.userId);
            if (repUser && !repUser.roles.includes('org_manager')) S.update('users', repUser.id, { roles: [...repUser.roles, 'org_manager'], orgId: repUser.orgId || orgId });
            N.push([vals.userId], { title: 'You are now a representative', body: `${o.name} added you as ${vals.role}.`, type: 'success', link: '/organizations/' + orgId });
            IRL.audit.log('org.rep.add', `${PG.userName(vals.userId)} added to ${o.name}`, orgId);
            m.close(); IRL.toast.ok('Representative added'); R.refresh({ keepScroll: true });
          },
        });
      }
      function submitVerification() {
        PG.modalForm({
          title: 'Request verification', submitLabel: 'Submit request', cols: 1,
          fields: [
            { name: 'note', label: 'Note to the IRL administrators', type: 'textarea', required: true, minLength: 20, rows: 4, span: true, placeholder: 'What the organization does and why the representatives are authorized.' },
            { name: 'documents', label: 'Supporting documents', type: 'files', multiple: true, maxFiles: 6, span: true },
          ],
          onSubmit: (vals, F2, m) => {
            S.insert('org_verifications', { __prefix: 'OVR', orgId, submittedBy: user.id, status: 'Pending', documents: vals.documents || [], note: vals.note, submittedAt: U.nowISO(), reviewedBy: null, reviewedAt: null, reviewNote: '' });
            S.update('organizations', orgId, { verificationStatus: 'Pending' });
            N.push(PG.moderators(), { title: 'Verification request', body: `${o.name} submitted documents for verification.`, type: 'info', link: '/admin?tab=verification' });
            IRL.audit.log('org.verify.request', `${o.name} requested verification`, orgId);
            m.close(); IRL.toast.ok('Verification request submitted'); R.refresh({ keepScroll: true });
          },
        });
      }
      return root;
    },
  });

  /* ================= organization profile ================= */
  R.add({
    path: '/organizations/:id', access: 'public', layout: (u) => (u ? 'app' : 'public'), title: 'Organization', skeleton: 4,
    render: ({ user, params }) => {
      const o = S.get('organizations', params.id);
      if (!o || o.deletedAt) return PG.gone('Organization not found', 'This profile does not exist.', { actions: raw(UI.btn({ label: 'Back to directory', href: '/organizations' })) });
      const pub = o.listing === 'public-info';
      const safeSite = U.safeUrl(o.website);
      const cats = (o.categories || []).map((c) => PG.catChip(c));
      const relatedProjects = PG.visibleProjects(user).filter((p) => (p.technology || []).some((x) => (o.areas || []).some((a) => x.toLowerCase().includes(a.toLowerCase().split(' ')[0]) ))).slice(0, 3);
      const sponsorOps = S.filter('sponsorships', (s) => !s.deletedAt && s.sponsorId === o.id && s.status === 'Active');
      const manage = userCanManage(user, o);
      const chips = (arr, empty) => (arr && arr.length ? raw(h`<div class="chip-row">${raw(arr.map((x) => `<span class="chip chip-static" style="--cat-accent:var(--accent)">${U.esc(x)}</span>`).join(''))}</div>`) : raw(`<p class="muted small">${empty}</p>`));
      const listChips = (arr, empty) => (arr && arr.length ? raw(h`<div class="list">${raw(arr.map((x) => `<div class="list-row">${ic('check', 16)}<div class="list-row-main"><b>${U.esc(x)}</b></div></div>`).join(''))}</div>`) : raw(`<p class="muted small">${empty}</p>`));
      const main = [
        UI.card({ title: 'About', icon: 'info', body: h`<p class="t2 pre-line">${o.description || '—'}</p><dl class="kv"><dt>Type</dt><dd>${o.type || '—'}</dd>${o.ministry ? raw(h`<dt>Ministry</dt><dd>${o.ministry}</dd>`) : ''}<dt>Organization group</dt><dd>${PG.orgGroup(o)}</dd><dt>Location</dt><dd>${[o.city, o.state].filter(Boolean).join(', ') || '—'}</dd><dt>Verification</dt><dd>${o.verified ? 'Verified profile' : (o.verificationStatus || 'Not verified')}</dd></dl>` }),
        UI.card({ title: 'Areas of work and problem categories', icon: 'target', body: h`<div class="stack"><div><b class="small">Areas of work</b>${chips(o.areas, 'Not published.')}</div><div><b class="small">Problem categories on IRL</b>${cats.length ? raw(h`<div class="chip-row">${raw(cats.map((c) => c).join(''))}</div>`) : raw('<p class="muted small">None selected.</p>')}</div></div>` }),
        UI.card({ title: 'Programmes and innovation requirements', icon: 'flask-conical', body: h`<div class="stack"><div><b class="small">Current programmes</b>${listChips(o.programs, 'Not published.')}</div><div><b class="small">Innovation requirements</b><p class="t2 pre-line">${o.innovationRequirements || '—'}</p></div></div>` }),
        UI.card({ title: 'Collaboration and sponsorship', icon: 'handshake', body: h`<div class="stack"><div><b class="small">Collaboration opportunities</b>${listChips(o.collaboration, 'Not published.')}</div><div><b class="small">Sponsorship programmes</b>${sponsorOps.length ? raw(h`<div class="list">${raw(sponsorOps.map((s) => UI.listRow({ icon: 'hand-coins', title: s.title, sub: `${s.type} · ${s.amountText || PG.inr(s.amount)} · apply by ${U.fmtDate(s.deadline)}`, href: '/sponsorship/opportunities/' + s.id })).join(''))}</div>`) : listChips(o.sponsorshipPrograms, 'No open sponsorship right now.')}</div></div>` }),
        UI.card({ title: 'Projects that could fit this organization', icon: 'lightbulb', body: relatedProjects.length ? raw(h`<div class="cards">${raw(relatedProjects.map((p) => PG.projectCard(p, user)).join(''))}</div>`) : raw('<p class="muted small">No published project clearly matches the published areas yet.</p>') }),
      ].filter(Boolean);
      const aside = [
        UI.card({ title: 'Contact and channels', icon: 'mail', body: UI.kv([
          ['Official website', safeSite ? raw(h`<a href="${safeSite}" target="_blank" rel="noopener noreferrer">${safeSite.replace(/^https?:\/\//, '')} ${ic('external-link', 13)}</a>`) : '—'],
          ['Public contact', o.publicContact || '—'],
          ['Application channels', (o.applicationChannels || []).join('; ') || '—'],
          ['Appointment availability', o.appointmentAvailability || (pub ? 'Not available through IRL — use the official channels' : 'Request through the Appointment Center')],
        ]) }),
        UI.card({ title: 'Actions', icon: 'sliders-horizontal', body: h`<div class="stack">${raw([
          !pub && o.verified ? UI.btn({ label: 'Request an appointment', icon: 'calendar-days', block: true, href: R.href('/appointments/new', { org: o.id }) }).__raw : '',
          pub && safeSite ? UI.btn({ label: 'Open the official website', icon: 'external-link', variant: 'soft', block: true, href: safeSite, attrs: ' target="_blank" rel="noopener noreferrer"' }).__raw : '',
          manage ? UI.btn({ label: 'Manage this profile', icon: 'sliders-horizontal', variant: 'soft', block: true, href: R.href('/organizations/manage', { org: o.id }) }).__raw : '',
          PG.flagBtn(user, 'organization', o.id, 'this listing').__raw,
        ].filter(Boolean).join(''))}</div>` }),
        UI.card({ title: pub ? 'About this listing' : 'Verification', icon: o.verified ? 'shield-check' : 'shield-alert', body: pub ? h`<p class="small">This is a public-information listing: the description uses only information published by the organization itself. It is shown as a research reference and is <b>not an IRL partner</b>. IRL does not publish private contact details — use the official website.</p>${raw(h`<p class="small muted">Source note: ${o.sourceNote || 'Public information.'}</p>`)}` : h`<p class="small">Status: <b>${o.verificationStatus || 'Not requested'}</b>.${o.verified ? ' Verified by ' + PG.userName(o.verifiedBy) + ' · ' + U.fmtDate(o.verifiedAt) + '.' : ' Verification is requested by organization representatives and approved by IRL administrators.'}</p>` }),
      ].filter(Boolean);
      const root = PG.node(h`<div class="stack">${UI.pageHead({ title: o.name, sub: `${PG.orgGroup(o)}${o.verified ? ' · verified IRL profile' : pub ? ' · public information listing' : ''}`, kicker: o.demo ? raw('<span class="badge b-demo">Demo organization</span>') : pub ? raw('<span class="pill pill-info">Public listing</span>') : '', icon: 'building', crumbs: [{ label: 'Organizations', href: '/organizations' }] })}<div class="split"><div class="stack">${raw(main.map(PG.str).join(''))}</div><aside class="stack aside">${raw(aside.map(PG.str).join(''))}</aside></div></div>`);
      PG.lazy(root);
      return root;
    },
  });
})();
