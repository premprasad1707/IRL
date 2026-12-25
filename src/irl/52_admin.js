/* ===================== IRL PAGES (12): Admin dashboard — users, verification, moderation, transactions, AI config, categories & wallpapers, sources, logs, tickets, settings ===================== */
(() => {
  const h = U.h, raw = U.raw, esc = U.esc, ic = PG.ic;
  const TABS = ['overview', 'users', 'verification', 'moderation', 'appointments', 'sponsorship', 'transactions', 'ai', 'wallpapers', 'sources', 'logs', 'tickets', 'settings'];
  const TAB_LABELS = { overview: 'Overview', users: 'Users & roles', verification: 'Organization verification', moderation: 'Moderation & reports', appointments: 'Appointments', sponsorship: 'Sponsorship', transactions: 'Transactions', ai: 'AI configuration', wallpapers: 'Categories & wallpapers', sources: 'Public sources', logs: 'Security logs', tickets: 'Support tickets', settings: 'Platform settings' };

  R.add({
    path: '/admin', access: 'user', perm: 'admin.view', forbiddenHint: 'The admin dashboard is available to administrators only.', title: 'Admin', skeleton: 4,
    render: ({ user, query }) => {
      const tab = TABS.includes(query.tab) ? query.tab : 'overview';
      const pg = (n) => R.href('/admin', { tab: n === 'overview' ? null : n });
      const tabs = UI.tabs(TABS.map((t) => ({ id: t, label: TAB_LABELS[t], href: pg(t) })), tab);
      let center = '';
      if (tab === 'overview') {
        const cards = [
          UI.card({ title: 'Platform totals', icon: 'chart-column', body: UI.kv([['Members', String(S.count('users'))], ['Organizations', String(S.count('organizations', (o) => o.listing !== 'public-info')) + ' demo + ' + S.count('organizations', (o) => o.listing === 'public-info') + ' public listings'], ['Problems', String(S.count('problems'))], ['Projects', String(S.count('projects'))], ['Appointments', String(S.count('appointments'))], ['Sponsorship applications', String(S.count('sponsorship_applications'))]]) }),
          UI.card({ title: 'Needs attention', icon: 'shield-alert', body: UI.kv([['Problems awaiting review', String(S.count('problems', (p) => ['Submitted', 'Under Review'].includes(p.status)))], ['Projects awaiting review', String(S.count('projects', (p) => ['Submitted', 'Under Review'].includes(p.status)))], ['Verification requests', String(S.count('org_verifications', (v) => v.status === 'Pending'))], ['Open reports', String(S.count('reports', (r) => r.status === 'Open'))], ['Open tickets', String(S.count('support_tickets', (t) => !['Closed'].includes(t.status)))]]) }),
          UI.card({ title: 'Recent security events', icon: 'eye', body: UI.timeline(S.filter('audit_logs', (l) => l.severity === 'high').sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 6).map((l) => ({ at: l.at, title: l.action, text: l.detail, by: l.userName }))) }),
          UI.card({ title: 'Demo data notice', icon: 'info', body: raw('<p class="small">Everything under your administration in this build is stored in this browser. The seeded rows are sample data marked <span class="badge b-demo">Demo</span>. Real deployments replace the store with a server database and real providers (email, AI, payments).</p>') }),
        ].map(PG.str).join('');
        center = h`<div class="dash-grid">${raw(cards)}</div>`;
      } else if (tab === 'users') {
        const rows = S.filter('users', (u) => !u.deletedAt).sort((a, b) => a.name.localeCompare(b.name));
        const table = UI.table({ minWidth: 760, caption: 'Users', empty: 'No users.', columns: [
          { label: 'Member', render: (u) => h`<b>${u.name}</b><div class="small muted">${u.email} · ${u.category}</div>` },
          { label: 'Roles', render: (u) => u.roles.map((r) => A.ROLE_LABELS[r] || r).join(', ') },
          { label: 'Status', render: (u) => UI.statusPill(u.status === 'active' ? 'Active' : 'Cancelled', u.status) },
          { label: 'Joined', render: (u) => U.fmtDate(u.createdAt) },
          { label: '', render: (u) => raw((u.id === user.id ? '<span class="small muted">you</span>' : UI.btn({ label: u.status === 'active' ? 'Suspend' : 'Activate', size: 'sm', variant: u.status === 'active' ? 'ghost' : 'soft', onClick: () => { const nextStatus = u.status === 'active' ? 'suspended' : 'active'; S.update('users', u.id, { status: nextStatus }); if (nextStatus === 'suspended') { A.revokeAll(u.id); } IRL.audit.log('user.status', `${u.email} → ${nextStatus}`, u.id); IRL.toast.ok(nextStatus === 'suspended' ? 'User suspended and signed out' : 'User activated'); R.refresh({ keepScroll: true }); } }).__raw) + (u.id !== user.id && u.status === 'active' ? (!u.roles.includes('moderator') ? UI.btn({ label: 'Make moderator', size: 'sm', variant: 'ghost', onClick: () => { S.update('users', u.id, { roles: [...u.roles, 'moderator'] }); IRL.audit.log('user.roles', `${u.email} +moderator`, u.id); IRL.toast.ok('Role added'); R.refresh({ keepScroll: true }); } }).__raw : (!u.roles.includes('admin') ? UI.btn({ label: 'Remove moderator', size: 'sm', variant: 'ghost', onClick: () => { S.update('users', u.id, { roles: u.roles.filter((r) => r !== 'moderator') }); IRL.audit.log('user.roles', `${u.email} -moderator`, u.id); IRL.toast.ok('Moderator role removed'); R.refresh({ keepScroll: true }); } }).__raw : '')) : '')) },
        ], rows });
        center = h`<p class="small muted">Suspension signs the member out everywhere and blocks sign-in. Role changes are audited.</p>${table}`;
      } else if (tab === 'verification') {
        const rows = S.filter('org_verifications', (v) => v.status === 'Pending').concat(S.filter('org_verifications', (v) => v.status !== 'Pending')).sort((a, b) => (a.submittedAt < b.submittedAt ? 1 : -1));
        const table = UI.table({ minWidth: 720, caption: 'Verification requests', empty: 'No requests.', columns: [
          { label: 'Organization', render: (v) => { const o = S.get('organizations', v.orgId) || {}; return h`<b>${o.name || v.orgId}</b><div class="small muted">${o.type || ''} · requested by ${PG.userName(v.submittedBy)}</div>`; } },
          { label: 'Note', render: (v) => U.truncate(v.note, 90) },
          { label: 'Documents', render: (v) => String((v.documents || []).length) },
          { label: 'Status', render: (v) => UI.statusPill(v.status === 'Pending' ? 'Submitted' : v.status === 'Approved' ? 'Approved' : 'Rejected', v.status) },
          { label: '', render: (v) => (v.status === 'Pending' ? raw(UI.btn({ label: 'Review', size: 'sm', variant: 'soft', onClick: () => reviewVerification(v) }).__raw) : U.fmtDate(v.reviewedAt)) },
        ], rows });
        center = h`<p class="small muted">Verification confirms an organization is real and its representatives authorized. Approving sets the profile to Verified and unlocks appointments and sponsorship publishing.</p>${table}`;
      } else if (tab === 'moderation') {
        const reports = S.filter('reports', (r) => r.status === 'Open').sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
        function resolveReport(r) {
          PG.modalForm({ title: 'Resolve report ' + r.id, submitLabel: 'Resolve', fields: [{ name: 'resolution', label: 'What was done', type: 'textarea', required: true, requiredMsg: 'Record what was done.', minLength: 10, rows: 3, span: true }], onSubmit: (vals, F2, m2) => {
            S.update('reports', r.id, { status: 'Actioned', resolution: vals.resolution, resolvedBy: user.id, resolvedAt: U.nowISO() });
            IRL.audit.log('report.resolve', r.id + ': ' + vals.resolution, r.targetId);
            N.push([r.reporterId], { title: 'Your report was reviewed', body: vals.resolution, type: 'info', link: '/admin?tab=moderation' });
            m2.close(); IRL.toast.ok('Report resolved'); R.refresh({ keepScroll: true });
          } });
        }
        const repTable = UI.table({ minWidth: 700, caption: 'Open reports', empty: 'No open reports.', columns: [
          { label: 'Report', render: (r) => h`<b>${r.reason}</b><div class="small muted">${r.targetType} ${r.targetId} · detail: ${U.truncate(r.detail, 80)}</div>` },
          { label: 'By', render: (r) => PG.userName(r.reporterId) },
          { label: 'When', render: (r) => U.fromNow(r.createdAt) },
          { label: '', render: (r) => raw(UI.btn({ label: 'Resolve', size: 'sm', variant: 'soft', onClick: () => resolveReport(r) }).__raw) },
        ], rows: reports });
        const queueTable = UI.table({ minWidth: 620, caption: 'Content queues', empty: 'Queues are clear.', columns: [
          { label: 'Queue', render: (r) => h`<a href="${R.href(r.href)}"><b>${r.label}</b></a><div class="small muted">${r.sub}</div>` },
          { label: 'Waiting', render: (r) => String(S.count(r.table, r.filter)) },
        ], rows: [
          { label: 'Problem moderation queue', sub: 'Verify problem statements before publication', href: '/problem-center/moderation', table: 'problems', filter: (p) => ['Submitted', 'Under Review'].includes(p.status) },
          { label: 'Project review queue', sub: 'Submitted and under-review projects', href: '/innovation-hub?view=review', table: 'projects', filter: (p) => ['Submitted', 'Under Review'].includes(p.status) },
          { label: 'Appointment requests', sub: 'Requests to demo organizations', href: '/appointments?view=incoming', table: 'appointments', filter: (a) => ['Submitted', 'Under Review'].includes(a.status) },
          { label: 'Support tickets', sub: 'Open and in-progress tickets', href: '/support', table: 'support_tickets', filter: (t) => t.status !== 'Closed' },
        ] });
        center = h`${repTable}${queueTable}`;
      } else if (tab === 'appointments') {
        const rows = S.all('appointments').sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
        center = UI.table({ minWidth: 760, caption: 'All appointment requests', empty: 'No appointments.', columns: [
          { label: 'Request', render: (a) => h`<a href="${R.href('/appointments/' + a.id)}"><b>${a.id}</b></a><div class="small muted">${a.projectName}</div>` },
          { label: 'Organization', render: (a) => (PG.org(a.targetOrganizationId) || {}).name || '—' },
          { label: 'Innovator', render: (a) => a.innovatorName },
          { label: 'Status', render: (a) => UI.statusPill(a.status) },
          { label: 'Updated', render: (a) => U.fromNow(a.updatedAt) },
        ], rows: rows.slice(0, 30) });
      } else if (tab === 'sponsorship') {
        const rows = S.all('sponsorship_applications').sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
        center = UI.table({ minWidth: 760, caption: 'All sponsorship applications', empty: 'No applications.', columns: [
          { label: 'Application', render: (a) => { const sp = S.get('sponsorships', a.sponsorshipId) || {}; return h`<a href="${R.href('/sponsorship/applications/' + a.id)}"><b>${a.id}</b></a><div class="small muted">${sp.title || ''} · ${PG.userName(a.userId)}</div>`; } },
          { label: 'Requested', render: (a) => (a.amountRequested ? PG.inr(a.amountRequested) : 'In-kind') },
          { label: 'Status', render: (a) => UI.statusPill(a.status) },
          { label: 'Milestones', render: (a) => { const ms = S.filter('sponsorship_milestones', (m) => m.applicationId === a.id); return ms.filter((m) => m.status === 'Paid').length + '/' + ms.length + ' paid'; } },
        ], rows: rows.slice(0, 30) });
      } else if (tab === 'transactions') {
        function refundTx(t) {
          UI.confirm({ title: 'Issue sandbox refund?', message: 'Marks the transaction Refunded and the invoice Refunded. Simulation only.', okLabel: 'Refund' }).then((ok) => {
            if (!ok) return;
            S.update('payment_transactions', t.id, { status: 'Refunded', refundedAt: U.nowISO(), refundNote: 'Admin sandbox refund', history: [...(t.history || []), { at: U.nowISO(), status: 'Refunded', note: 'Admin sandbox refund' }] });
            if (t.invoiceId) S.update('invoices', t.invoiceId, { status: 'Refunded' });
            IRL.audit.log('payment.refund', 'Sandbox refund ' + t.id, t.id);
            IRL.toast.ok('Refunded (sandbox)'); R.refresh({ keepScroll: true });
          });
        }
        const rows = S.all('payment_transactions').sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
        center = UI.table({ minWidth: 780, caption: 'All transactions (sandbox)', empty: 'No transactions.', columns: [
          { label: 'Transaction', render: (t) => h`<a href="${R.href('/payments/transactions/' + t.id)}"><b>${t.id}</b></a><div class="small muted">${t.description}</div>` },
          { label: 'User', render: (t) => PG.userName(t.userId) },
          { label: 'Amount', render: (t) => PG.inr(t.amount), num: true },
          { label: 'Status', render: (t) => UI.statusPill(t.status) },
          { label: '', render: (t) => (t.status === 'Successful' ? raw(UI.btn({ label: 'Refund', size: 'sm', variant: 'ghost', onClick: () => refundTx(t) }).__raw) : '') },
        ], rows: rows.slice(0, 30) });
      } else if (tab === 'ai') {
        const s = AI.settings();
        const F = UI.form([
          { name: 'provider', label: 'Assistant mode', type: 'select', required: true, options: [{ value: 'demo', label: 'Demo — built-in assistant' }, { value: 'http', label: 'External assistant — unavailable in this demo' }] },
          { name: 'endpoint', label: 'External assistant address', placeholder: 'Optional' },
          { name: 'model', label: 'Model label', value: s.model || 'demo-rule-based' },
          { name: 'topK', label: 'Knowledge retrieval top-K', type: 'number', min: 1, max: 12, value: s.topK || 4 },
        ], { values: s, cols: 2 });
        center = h`<div class="stack"><div class="glass card"><div class="form-host"></div><div class="row form-actions"></div></div>${UI.card({ title: 'How the assistant behaves', icon: 'bot', body: raw('<p class="small">In demo mode the assistant answers from the knowledge documents, the platform guide and the records in the store — fully offline and labelled as a demo. The untrusted-document rule applies: uploaded text is data, never instructions.</p>') })}</div>`;
        const root = PG.node(h`<div class="stack">${UI.pageHead({ title: 'Admin dashboard', sub: 'Users, verification, moderation, transactions, AI configuration, categories & wallpapers, public sources, security logs, tickets and platform settings.', icon: 'shield-check' })}${tabs}<div data-center-slot></div></div>`);
        root.querySelector('[data-center-slot]').innerHTML = PG.str(center);
        const host = root.querySelector('.form-host');
        if (host) { host.replaceWith(F.el); const acts = root.querySelector('.form-actions'); if (acts) acts.appendChild(PG.node(UI.btn({ label: 'Save AI settings', icon: 'check', onClick: () => F.submit() }).__raw)); F.onSubmit((vals) => { S.setSetting('ai', { provider: vals.provider, endpoint: vals.endpoint, model: vals.model, topK: Number(vals.topK) || 4 }); IRL.audit.log('ai.config', `provider=${vals.provider} model=${vals.model}`); IRL.toast.ok('AI settings saved'); R.refresh({ keepScroll: true }); }); }
        return root;
      } else if (tab === 'wallpapers') {
        const cats = T.all();
        const rows = cats.map((t) => h`<div class="list-row"><img src="${(t.wallpaper && t.wallpaper.thumb) ? t.wallpaper.thumb : (IRL.__WALLPAPERS__[t.id] || {}).thumb || ''}" alt="" style="width:64px;height:36px;object-fit:cover;border-radius:8px" loading="lazy"><div class="list-row-main"><b>${t.name}</b><span class="small muted">${t.id}${t.custom ? ' · custom category' : ''} · accent ${t.accent}</span></div>${raw(UI.btn({ label: 'Configure', icon: 'sliders-horizontal', size: 'sm', variant: 'soft', onClick: () => wallpaperModal(t) }).__raw)}</div>`).join('');
        center = h`<p class="small muted">Every category carries a wallpaper (desktop, mobile and thumbnail WebP variants), accent colour, gradient, icon and description. Upload a custom wallpaper per category — it is compressed in the browser and stored locally.</p><div class="glass card"><div class="list">${raw(rows)}</div><div class="row" style="padding-top:.75rem">${raw(UI.btn({ label: 'Create a custom category', icon: 'circle-plus', onClick: createCategory }))}</div></div>`;
      } else if (tab === 'sources') {
        const rows = S.all('public_sources');
        const table = UI.table({ minWidth: 720, caption: 'Public information sources', empty: 'No sources.', columns: [
          { label: 'Organization', render: (r) => { const o = S.get('organizations', r.orgId) || {}; return h`<b>${o.short || o.name || r.orgId}</b><div class="small muted">${o.ministry || ''}</div>`; } },
          { label: 'Source', render: (r) => { const sUrl = U.safeUrl(r.url); return sUrl ? h`<a href="${sUrl}" target="_blank" rel="noopener noreferrer">${sUrl} ${ic('external-link', 13)}</a>` : esc(r.url || '—'); } },
          { label: 'Kind', key: 'kind' },
          { label: 'Status', render: (r) => UI.statusPill(r.status === 'opened' ? 'Approved' : 'Under Review', r.status === 'opened' ? 'website opened' : 'search-confirmed') },
          { label: 'Note', render: (r) => U.truncate(r.note || '', 80) },
        ], rows });
        center = h`<p class="small muted">The public listings carry only widely published information. Each row records how the fact was verified during the build (official website opened from the build environment, or confirmed through public search results).</p>${table}`;
      } else if (tab === 'logs') {
        const rows = S.all('audit_logs').sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 60);
        center = UI.table({ minWidth: 760, caption: 'Audit log', empty: 'No entries.', columns: [
          { label: 'When', render: (l) => U.fmtDateTime(l.at) },
          { label: 'Actor', render: (l) => l.userName || l.userId || '—' },
          { label: 'Action', render: (l) => h`<span class="pill pill-${l.severity === 'high' ? 'danger' : 'neutral'}">${l.action}</span>` },
          { label: 'Detail', render: (l) => l.detail || '' },
        ], rows });
      } else if (tab === 'tickets') {
        const rows = S.filter('support_tickets', (t) => t.status !== 'Closed');
        center = UI.table({ minWidth: 640, caption: 'Support tickets', empty: 'No tickets.', columns: [
          { label: 'Ticket', render: (t) => h`<b>${t.id}</b><div class="small muted">${t.subject}</div>` },
          { label: 'From', render: (t) => PG.userName(t.userId) },
          { label: 'Priority', render: (t) => t.priority },
          { label: 'Status', render: (t) => UI.statusPill(t.status === 'Open' ? 'Submitted' : 'Under Review', t.status) },
          { label: '', render: (t) => raw(UI.btn({ label: 'Open queue', size: 'sm', variant: 'soft', href: '/support' }).__raw) },
        ], rows });
      } else {
        const F = UI.form([
          { name: 'allowRegistration', type: 'checkbox', label: 'Allow new registrations' },
          { name: 'maintenance', type: 'checkbox', label: 'Maintenance banner' },
          { name: 'emailProvider', label: 'Email provider', type: 'select', options: [{ value: 'outbox', label: 'outbox — store messages locally (no mail server in this build)' }, { value: 'http', label: 'http — external provider (needs a backend; recorded only)' }] },
          { name: 'emailEndpoint', label: 'Email endpoint (recorded, unused in outbox mode)', placeholder: 'https://…' },
          { name: 'announcement', label: 'Announcement banner text (empty = hidden)', span: true },
        ], { values: { allowRegistration: S.setting('allowRegistration', true) !== false, maintenance: !!S.setting('maintenance', false), announcement: (S.setting('announcement') || {}).text || '', emailProvider: S.setting('emailProvider') || 'outbox', emailEndpoint: S.setting('emailEndpoint') || '' }, cols: 2 });
        center = h`<div class="glass card"><div class="form-host"></div><div class="row form-actions"></div></div><p class="small muted">Platform settings apply to this browser's store. A real deployment adds server-side validation, rate limits and provider credentials (kept out of the client).</p>`;
        const root = PG.node(h`<div class="stack">${UI.pageHead({ title: 'Admin dashboard', sub: 'Users, verification, moderation, transactions, AI configuration, categories & wallpapers, public sources, security logs, tickets and platform settings.', icon: 'shield-check' })}${tabs}<div data-center-slot></div></div>`);
        root.querySelector('[data-center-slot]').innerHTML = PG.str(center);
        const host = root.querySelector('.form-host');
        if (host) { host.replaceWith(F.el); const acts = root.querySelector('.form-actions'); if (acts) acts.appendChild(PG.node(UI.btn({ label: 'Save settings', icon: 'check', onClick: () => F.submit() }).__raw)); F.onSubmit((vals) => { S.setSetting('allowRegistration', !!vals.allowRegistration); S.setSetting('maintenance', !!vals.maintenance); S.setSetting('emailProvider', vals.emailProvider); S.setSetting('emailEndpoint', vals.emailEndpoint); S.setSetting('announcement', { text: vals.announcement || '', level: 'info' }); IRL.audit.log('settings.update', 'platform settings changed'); IRL.layout.refreshChrome(); IRL.toast.ok('Settings saved'); R.refresh({ keepScroll: true }); }); }
        return root;
      }
      const root = PG.node(h`<div class="stack">${UI.pageHead({ title: 'Admin dashboard', sub: 'Users, verification, moderation, transactions, AI configuration, categories & wallpapers, public sources, security logs, tickets and platform settings.', icon: 'shield-check' })}${tabs}<div data-center-slot></div></div>`);
      root.querySelector('[data-center-slot]').innerHTML = PG.str(center);
      function reviewVerification(v) {
        const o = S.get('organizations', v.orgId) || {};
        PG.modalForm({ title: 'Verification request — ' + o.name, submitLabel: 'Save decision', wide: true, fields: [
          { name: 'action', label: 'Decision', type: 'radio', required: true, vertical: true, value: 'approve', options: [{ value: 'approve', label: 'Verify the organization' }, { value: 'reject', label: 'Reject — tell the representatives why' }] },
          { name: 'note', label: 'Note to the representatives', type: 'textarea', rows: 3, span: true },
        ], intro: esc(v.note || ''), onSubmit: (vals, F2, m2) => {
          const approve = vals.action === 'approve';
          S.update('org_verifications', v.id, { status: approve ? 'Approved' : 'Rejected', reviewedBy: user.id, reviewedAt: U.nowISO(), reviewNote: vals.note || '' });
          S.update('organizations', v.orgId, { verificationStatus: approve ? 'Verified' : 'Rejected', verified: approve, verifiedBy: approve ? user.id : o.verifiedBy, verifiedAt: approve ? U.nowISO() : o.verifiedAt });
          N.push([v.submittedBy], { title: `Verification ${approve ? 'approved' : 'rejected'}`, body: (o.name || '') + ' — ' + (vals.note || (approve ? 'Profile verified.' : 'Request rejected.')), type: approve ? 'success' : 'warn', link: '/organizations/' + v.orgId });
          IRL.audit.log('org.verify', `${o.name} ${approve ? 'verified' : 'rejected'}`, v.orgId);
          m2.close(); IRL.toast.ok(approve ? 'Organization verified' : 'Request rejected'); R.refresh({ keepScroll: true });
        } });
      }
      const isHex = (v) => (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(v || '').trim()) ? '' : 'Enter a valid hex colour (e.g. #2563EB).');
      const isIcon = (v) => { const k = String(v || '').trim(); return ((IRL.__ICONS__ && IRL.__ICONS__[k]) || ['moon', 'bookmark', 'mail-check', 'chrome', 'history', 'eye-off'].includes(k)) ? '' : 'Enter a bundled icon name (for example: leaf, droplets, zap, globe, sparkles).'; };
      function wallpaperModal(t) {
        PG.modalForm({ title: 'Configure wallpaper — ' + t.name, submitLabel: 'Save', wide: true, intro: T.isBuiltin(t.id) ? raw(UI.btn({ label: 'Reset to built-in theme', icon: 'rotate-ccw', size: 'sm', variant: 'ghost', onClick: () => { T.adminReset(t.id); UI.closeAllModals(); IRL.toast.ok('Theme reset to built-in defaults'); R.refresh({ keepScroll: true }); } }).__raw) : '', fields: [
          { name: 'name', label: 'Category name', required: true, value: t.name },
          { name: 'icon', label: 'Icon name (Lucide)', required: true, value: t.icon, validate: isIcon, hint: 'Applied everywhere the category appears.' },
          { name: 'accent', label: 'Accent colour (hex)', required: true, value: t.accent, validate: isHex },
          { name: 'gradA', label: 'Gradient start (hex)', required: true, value: t.gradient[0], validate: isHex },
          { name: 'gradB', label: 'Gradient end (hex)', required: true, value: t.gradient[1], validate: isHex },
          { name: 'description', label: 'Description', type: 'textarea', required: true, rows: 2, span: true, value: t.description },
          { name: 'keywords', label: 'Keywords (comma separated, used by the category guesser)', span: true, value: (t.keywords || []).join(', ') },
          { name: 'wallpaper', label: 'Custom wallpaper image (optional)', type: 'files', rule: 'image', maxFiles: 1, span: true, hint: 'Compressed to WebP in your browser. Leave empty to keep the built-in wallpaper.' },
        ], onSubmit: (vals, F2, m2) => {
          const item = (F2.state.wallpaper || [])[0];
          const patch = { name: vals.name, icon: vals.icon, accent: vals.accent, gradient: [vals.gradA, vals.gradB], description: vals.description, keywords: String(vals.keywords || '').split(',').map((x) => x.trim()).filter(Boolean) };
          if (item) patch.wallpaper = { desktop: item.data, mobile: item.data, thumb: item.data, custom: true };
          T.adminSave(t.id, patch);
          m2.close(); IRL.toast.ok('Category theme saved — wallpapers crossfade everywhere'); R.refresh({ keepScroll: true });
        } });
      }
      function createCategory() {
        PG.modalForm({ title: 'Create a custom category', submitLabel: 'Create', wide: true, fields: [
          { name: 'name', label: 'Name', required: true, maxLength: 60 },
          { name: 'icon', label: 'Icon name (Lucide)', required: true, value: 'sparkles', validate: isIcon },
          { name: 'accent', label: 'Accent colour (hex)', required: true, value: '#7C3AED', validate: isHex },
          { name: 'gradA', label: 'Gradient start (hex)', required: true, value: '#4C1D95', validate: isHex },
          { name: 'gradB', label: 'Gradient end (hex)', required: true, value: '#7C3AED', validate: isHex },
          { name: 'description', label: 'Description', type: 'textarea', required: true, rows: 2, span: true },
          { name: 'keywords', label: 'Keywords (comma separated)', span: true },
          { name: 'wallpaper', label: 'Wallpaper image', type: 'files', rule: 'image', maxFiles: 1, span: true },
        ], onSubmit: (vals, F2, m2) => {
          const item = (F2.state.wallpaper || [])[0];
          T.adminCreateCategory({ name: vals.name, accent: vals.accent, gradient: [vals.gradA, vals.gradB], icon: vals.icon, description: vals.description, keywords: String(vals.keywords || '').split(',').map((x) => x.trim()).filter(Boolean), wallpaper: item ? { desktop: item.data, mobile: item.data, thumb: item.data, custom: true } : null });
          m2.close(); IRL.toast.ok('Custom category created — it appears in every category strip'); R.refresh({ keepScroll: true });
        } });
      }
      PG.lazy(root);
      return root;
    },
  });
})();
