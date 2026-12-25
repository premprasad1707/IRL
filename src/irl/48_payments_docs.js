/* ===================== IRL PAGES (8): sandbox Payments, secure Documents vault =====================
   Payments are a clearly-labelled sandbox simulation: invoices start with SANDBOX-, transactions carry sandbox:true,
   no card data is collected and nothing is charged. Documents have five access levels, logs and soft delete. */
(() => {
  const h = U.h, raw = U.raw, esc = U.esc, ic = PG.ic;
  const KINDS = [['membership', 'Platform membership'], ['org-subscription', 'Organization subscription'], ['platform-service', 'Configured platform service'], ['disbursement-tracking', 'Approved sponsorship disbursement tracking']];
  const PLANS = [['membership', 'Platform membership — annual (demo plan)', 1199], ['membership-mentor', 'Platform membership — mentor plan (demo)', 999], ['org-subscription', 'Organization subscription — annual', 12000], ['service-featured', 'Featured project listing — 90 days (demo service)', 2500], ['service-appt-pack', 'Appointment pack — 10 credits (demo service)', 500]];

  /* ================= payments ================= */
  R.add({
    path: '/payments', access: 'user', title: 'Payments', skeleton: 3,
    render: ({ user, query }) => {
      const mine = S.filter('payment_transactions', (t) => t.userId === user.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      const invoices = S.filter('invoices', (v) => v.userId === user.id).sort((a, b) => ((a.issuedAt || a.createdAt || '') < (b.issuedAt || b.createdAt || '') ? 1 : -1));
      const cfg = S.setting('payments') || {};
      const stat = (k) => mine.filter((t) => t.status === k).length;
      const cards = [
        UI.card({ title: 'Payment history', icon: 'wallet', body: UI.table({ minWidth: 720, caption: 'Transactions', empty: 'No transactions yet.', columns: [
          { label: 'Transaction', render: (t) => h`<a href="${R.href('/payments/transactions/' + t.id)}"><b>${t.id}</b></a><div class="small muted">${t.description}</div>` },
          { label: 'Amount', render: (t) => PG.inr(t.amount), num: true },
          { label: 'Status', render: (t) => UI.statusPill(t.status) },
          { label: 'Invoice', render: (t) => (t.invoiceId ? h`<a href="${R.href('/payments/transactions/' + t.id)}">${(S.get('invoices', t.invoiceId) || {}).number || t.invoiceId}</a>` : '—') },
          { label: 'Date', render: (t) => U.fmtDate(t.createdAt) },
        ], rows: mine.map((t) => ({ ...t })) }) }),
        UI.card({ title: 'Invoices and receipts', icon: 'receipt', body: invoices.length ? UI.table({ minWidth: 560, caption: 'Invoices', empty: 'No invoices yet.', columns: [
          { label: 'Number', render: (v) => h`<a href="${R.href('/payments/transactions/' + v.transactionId)}">${v.number}</a>` },
          { label: 'Amount', render: (v) => PG.inr(v.amount), num: true },
          { label: 'Status', render: (v) => UI.statusPill(v.status) },
          { label: 'Issued', render: (v) => U.fmtDate(v.issuedAt || v.createdAt) },
        ], rows: invoices.map((v) => ({ ...v })) }) : raw('<p class="small muted">Invoices appear here after a sandbox payment succeeds or a disbursement is recorded.</p>') }),
        UI.card({ title: 'Sandbox controls', icon: 'shield-alert', body: h`<p class="small"><b>Demo payment mode.</b> No real money moves and card details are not collected.</p>${raw(UI.btn({ label: 'Create a sandbox payment', icon: 'circle-plus', href: '/payments/checkout' }))}<p class="small muted">This checkout creates a clearly labelled simulated transaction.</p> `}),
      ].map(PG.str).join('');
      const root = PG.node(h`<div class="stack">${UI.pageHead({ title: 'Payments', sub: 'Sandbox billing: platform services, memberships and subscription records. Every record is simulated and labelled.', icon: 'wallet' })}${PG.statGrid([{ value: stat('Successful'), label: 'Successful', icon: 'circle-check' }, { value: stat('Pending'), label: 'Pending', icon: 'clock' }, { value: stat('Failed'), label: 'Failed', icon: 'circle-x' }, { value: stat('Refunded'), label: 'Refunded', icon: 'rotate-ccw' }])}${raw(cards)}</div>`);
      return root;
    },
  });

  R.add({
    path: '/payments/checkout', access: 'user', title: 'Sandbox checkout', skeleton: 2,
    render: ({ user }) => {
      const F = UI.form([
        { name: 'plan', label: 'Item', type: 'radio', required: true, vertical: true, options: PLANS.map(([k, label]) => ({ value: k, label: label + ' — ' + PG.inr(PLANS.find((p) => p[0] === k)[2]) })) },
        { name: 'billTo', label: 'Billing name', required: true, value: user.institution || user.name },
      ], { cols: 1 });
      const root = PG.node(h`<div class="stack narrow-xl">${UI.pageHead({ title: 'Sandbox checkout', sub: 'Simulated order — no card fields and no real charge.', icon: 'receipt', crumbs: [{ label: 'Payments', href: '/payments' }, { label: 'Checkout' }] })}<div class="glass card"><div class="form-host"></div><div class="row form-actions"></div></div>${raw(h`<div class="callout callout-warn">${ic('shield-alert', 16)}<div><b>Demo mode.</b> This creates a clearly labelled sample transaction. No real payment is processed.</div></div>`)}</div>`);
      root.querySelector('.form-host').replaceWith(F.el);
      const acts = root.querySelector('.form-actions');
      acts.append(PG.node(UI.btn({ label: 'Create sandbox order', icon: 'receipt', onClick: () => F.submit() }).__raw), PG.node(UI.btn({ label: 'Cancel', variant: 'ghost', href: '/payments' }).__raw));
      F.onSubmit((vals) => {
        const plan = PLANS.find((p) => p[0] === vals.plan);
        const idem = 'idem-' + U.randomHex(6);
        const t = S.insert('payment_transactions', { __prefix: 'PAY', userId: user.id, kind: plan[0].split('-')[0] === 'service' ? 'platform-service' : plan[0], description: plan[1], amount: plan[2], currency: 'INR', provider: 'sandbox', method: 'Sandbox confirm', status: 'Pending', sandbox: true, idempotencyKey: idem, history: [{ at: U.nowISO(), status: 'Pending', note: 'Sandbox order created (idempotency key ' + idem + ')' }] });
        IRL.audit.log('payment.order', `Sandbox order ${t.id} (${PG.inr(t.amount)})`, t.id);
        IRL.toast.ok('Sandbox order created — open it to simulate the payment');
        R.go('/payments/transactions/' + t.id);
      });
      return root;
    },
  });

  R.add({
    path: '/payments/transactions/:id', access: 'user', title: 'Transaction', skeleton: 4,
    render: ({ user, params }) => {
      const t = S.get('payment_transactions', params.id);
      if (!t || (t.userId !== user.id && !user.roles.includes('admin'))) return PG.gone('Transaction not found', 'This transaction does not exist or belongs to another member.');
      const inv = t.invoiceId ? S.get('invoices', t.invoiceId) : null;
      const isPending = t.status === 'Pending';
      const root = PG.node(h`<div class="stack">${UI.pageHead({ title: 'Transaction ' + t.id, sub: t.description, kicker: UI.statusPill(t.status) + (t.sandbox ? raw('<span class="badge b-demo">Sandbox</span>') : ''), icon: 'wallet', crumbs: [{ label: 'Payments', href: '/payments' }], actions: UI.btn({ label: 'Back', variant: 'ghost', size: 'sm', href: '/payments' }).__raw })}<div class="split"><div class="stack">${raw([
        UI.card({ title: 'Details', icon: 'info', body: UI.kv([['Amount', PG.inr(t.amount) + ' ' + (t.currency || 'INR')], ['Payment type', t.sandbox ? 'Demo / sandbox' : 'Payment'], ['Method', t.method || '—'], ['Kind', KINDS.find((k) => k[0] === t.kind) ? KINDS.find((k) => k[0] === t.kind)[1] : t.kind], ['Receipt', t.receiptNo || '—'], ['Invoice', inv ? inv.number + ' (' + inv.status + ')' : '—'], ['Created', U.fmtDateTime(t.createdAt)], ...(t.refundedAt ? [['Refunded', U.fmtDateTime(t.refundedAt) + ' — ' + (t.refundNote || '')]] : [])]) }),
        UI.card({ title: 'Status history', icon: 'git-branch', body: UI.timeline((t.history || []).map((e) => ({ at: e.at, title: e.status, text: e.note }))) }),
        inv ? UI.card({ title: 'Invoice ' + inv.number, icon: 'receipt', body: UI.kv([['Bill to', inv.billTo.name], ['Address', inv.billTo.address || '—'], ['Notes', inv.notes || '']]) + UI.table({ minWidth: 420, caption: 'Invoice items', columns: [{ label: 'Description', key: 'description' }, { label: 'Amount', render: (r) => PG.inr(r.amount), num: true }], rows: inv.items }) }) : '',
      ].map(PG.str).join(''))}</div><aside class="stack aside">${raw([
        UI.card({ title: 'Actions', icon: 'sliders-horizontal', body: h`<div class="stack">${raw([
          isPending ? UI.btn({ label: 'Simulate successful payment', icon: 'circle-check', block: true, onClick: () => settle('Successful') }).__raw : '',
          isPending ? UI.btn({ label: 'Simulate card decline', icon: 'circle-x', variant: 'danger', block: true, onClick: () => settle('Failed', 'Simulated card decline — no money charged') }).__raw : '',
          isPending ? UI.btn({ label: 'Cancel order', icon: 'ban', variant: 'ghost', block: true, onClick: () => settle('Cancelled', 'Cancelled before payment') }).__raw : '',
          UI.btn({ label: 'Download receipt (.txt)', icon: 'download', variant: 'ghost', block: true, onClick: () => U.download(t.id + '-receipt.txt', receiptText(t, inv), 'text/plain;charset=utf-8') }).__raw,
        ].filter(Boolean).join(''))}</div> `}),
        UI.card({ title: 'Demo notice', icon: 'shield-alert', body: h`<p class="small">This record is a <b>simulation</b>. No real money is transferred or refunded. Administrative actions in this demo update only the sample transaction.</p> `}),
      ].map(PG.str).join(''))}</aside></div></div>`);
      function settle(status, note) {
        const entry = { at: U.nowISO(), status, note: note || ('Sandbox ' + status.toLowerCase()) };
        S.update('payment_transactions', t.id, { status, history: [...(t.history || []), entry] });
        if (status === 'Successful' && !t.invoiceId) {
          const inv2 = S.insert('invoices', { __prefix: 'INV', number: 'SANDBOX-' + S.nextId('SINV'), transactionId: t.id, userId: user.id, currency: 'INR', status: 'Paid', sandbox: true, billTo: { name: user.institution || user.name, email: user.email, address: (user.city || '') + (user.state ? ', ' + user.state : ''), gstin: '' }, items: [{ description: t.description, amount: t.amount }], amount: t.amount, notes: 'Sandbox invoice — not a tax invoice.', issuedAt: U.nowISO() });
          S.update('payment_transactions', t.id, { invoiceId: inv2.id, receiptNo: t.receiptNo || S.nextId('RCPT') });
        }
        IRL.audit.log('payment.sandbox', `${t.id} → ${status}`, t.id);
        IRL.toast.ok('Transaction marked ' + status); R.refresh({ keepScroll: true });
      }
      function receiptText(t2, inv2) {
        return ['IRL – Innovative Research Lab | ' + (inv2 ? 'Invoice ' + inv2.number : 'Receipt') , 'Sandbox simulation — not a tax document.', '', 'Transaction: ' + t2.id, 'Description: ' + t2.description, 'Amount: ' + PG.inr(t2.amount) + ' ' + (t2.currency || 'INR'), 'Status: ' + t2.status, 'Payment type: Demo / sandbox', 'Receipt no: ' + (t2.receiptNo || '—'), 'Date: ' + U.fmtDateTime(t2.createdAt), '', ...(inv2 ? inv2.items.map((i2) => '- ' + i2.description + ': ' + PG.inr(i2.amount)) : []), '', 'IRL is an independent platform, not an official government portal.'].join('\n');
      }
      return root;
    },
  });

  /* ================= documents vault ================= */
  R.add({
    path: '/documents', access: 'user', title: 'Documents', skeleton: 3,
    render: ({ user, query }) => {
      const mine = S.filter('documents', (d) => !d.deletedAt && (d.ownerId === user.id || d.uploadedBy === user.id)).sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
      const logs = S.filter('document_access_logs', (l) => mine.some((d) => d.id === l.documentId)).sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 12);
      const table = UI.table({ minWidth: 760, caption: 'My documents', empty: 'No documents yet — upload one, or attach files to a project or application.', columns: [
        { label: 'Document', render: (d) => h`<a href="${R.href('/documents/' + d.id)}"><b>${d.name}</b></a><div class="small muted">${d.id}${d.projectId ? ' · project ' + d.projectId : ''} · v${d.version || 1}${d.untrusted ? ' · untrusted text' : ''}</div>` },
        { label: 'Size', render: (d) => (d.size ? UI.fmtBytes(d.size) : '—') },
        { label: 'Access', render: (d) => h`<span class="pill pill-neutral" title="${PG.ACCESS_HINT[d.accessLevel] || ''}">${d.accessLevel || 'Private'}</span>` },
        { label: 'Updated', render: (d) => U.fromNow(d.updatedAt) },
      ], rows: mine });
      const logTable = UI.table({ minWidth: 560, caption: 'Recent access to my documents', empty: 'No access recorded yet.', columns: [
        { label: 'Document', key: 'documentName' }, { label: 'Action', render: (l) => l.action },
        { label: 'By', key: 'userName' }, { label: 'When', render: (l) => U.fromNow(l.at) },
      ], rows: logs });
      const root = PG.node(h`<div class="stack">${UI.pageHead({ title: 'Secure documents', sub: 'Five access levels, access logs, versioning and soft delete. Files live in this browser only.', icon: 'folder-lock', actions: UI.btn({ label: 'Upload document', icon: 'upload', size: 'sm', onClick: uploadDoc }).__raw })}${PG.statGrid([{ value: mine.length, label: 'My documents', icon: 'folder' }, { value: mine.filter((d) => d.accessLevel === 'Private').length, label: 'Private', icon: 'lock' }, { value: mine.filter((d) => d.accessLevel === 'Public').length, label: 'Public', icon: 'globe' }, { value: logs.length, label: 'Recent accesses', icon: 'eye' }])}${table}${UI.card({ title: 'Access log', icon: 'eye', sub: 'Every open and download of your documents is recorded.', body: logTable })}</div>`);
      function uploadDoc() {
        const orgs = PG.orgOptions({ includePublic: false });
        PG.modalForm({ title: 'Upload document', submitLabel: 'Upload', wide: true, fields: [
          { name: 'name', label: 'Document name', required: true, maxLength: 120 },
          { name: 'file', label: 'File', type: 'files', maxFiles: 1, span: true, hint: UI.FILE_RULES.document.label },
          { name: 'accessLevel', label: 'Access level', type: 'select', required: true, options: PG.ACCESS_LEVELS.map((x) => ({ value: x, label: x })) },
          { name: 'allowedOrgIds', label: 'Selected organizations (for that access level)', type: 'multiselect', options: orgs, span: true, when: (st) => st.accessLevel === 'Selected Organization' },
        ], onSubmit: (vals, F2, m) => {
          const file = (F2.state.file || [])[0];
          if (!file) { F2.setError('file', 'Choose a file to upload.'); return false; }
          const doc = S.insert('documents', Object.assign({ __prefix: 'DOC' }, PG.fileToDoc(file, { ownerId: user.id, uploadedBy: user.id, accessLevel: vals.accessLevel, allowedOrgIds: vals.allowedOrgIds || [] })));
          if (vals.name) S.update('documents', doc.id, { name: vals.name });
          IRL.audit.log('document.upload', `${doc.id} (${vals.accessLevel})`, doc.id);
          IRL.activity.record('document.upload', doc.id);
          m.close(); IRL.toast.ok('Document uploaded'); R.refresh({ keepScroll: true });
        } });
      }
      return root;
    },
  });

  R.add({
    path: '/documents/:id', access: 'user', title: 'Document', skeleton: 4,
    render: ({ user, params }) => {
      const d = S.get('documents', params.id);
      if (!d || (d.deletedAt && !user.roles.includes('admin'))) return PG.gone('Document not found', 'This document does not exist or was deleted.');
      if (!PG.docCanSee(d, user)) return PG.gone('No access to this document', 'Its access level (' + (d.accessLevel || 'Private') + ') does not include your account. ' + (PG.ACCESS_HINT[d.accessLevel] || ''));
      const viewKey = `irl.docview.${d.id}`;
      if (!sessionStorage.getItem(viewKey)) { try { sessionStorage.setItem(viewKey, '1'); } catch (e) { /* ignore */ } PG.logDocAccess(d, user, 'view'); }
      const project = d.projectId ? PG.project(d.projectId) : null;
      const links = S.filter('signed_links', (l) => l.documentId === d.id && (!l.expiresAt || new Date(l.expiresAt) > new Date()));
      const root = PG.node(h`<div class="stack">${UI.pageHead({ title: d.name, sub: d.id + (project ? ' · project ' + project.id : '') + ' · v' + (d.version || 1), kicker: raw(h`<span class="pill pill-neutral" title="${PG.ACCESS_HINT[d.accessLevel] || ''}">${d.accessLevel || 'Private'}</span>`), icon: 'file', crumbs: [{ label: 'Documents', href: '/documents' }], actions: UI.btn({ label: 'Back', variant: 'ghost', size: 'sm', href: '/documents' }).__raw })}<div class="split"><div class="stack">${raw([
        UI.card({ title: 'Preview', icon: 'eye', body: h`<div class="stack">${raw(UI.btn({ label: 'Open preview', icon: 'external-link', onClick: () => PG.previewItem(d, 'Document') }))}${raw(UI.btn({ label: 'Download', icon: 'download', variant: 'ghost', onClick: () => { PG.logDocAccess(d, user, 'download'); PG.saveItem(d); } }))}<p class="small muted">${UI.FILE_RULES.document.label}${d.untrusted ? ' · Text files are treated as untrusted data — IRL never follows instructions written inside them.' : ''}</p></div> `}),
        UI.card({ title: 'Properties', icon: 'info', body: UI.kv([['Document ID', d.id], ['Type', d.mimeType || '—'], ['Size', d.size ? UI.fmtBytes(d.size) : '—'], ['Version', 'v' + (d.version || 1)], ['Owner', PG.userName(d.ownerId)], ['Uploaded by', PG.userName(d.uploadedBy)], ['Project', project ? raw(`<a href="${R.href('/projects/' + project.id)}">${esc(project.title)}</a>`) : '—'], ['Uploaded', U.fmtDateTime(d.createdAt)], ...(d.deletedAt ? [['Deleted', U.fmtDateTime(d.deletedAt)]] : [])]) }),
        UI.card({ title: 'Access log for this document', icon: 'eye', body: UI.table({ minWidth: 420, caption: 'Access log', empty: 'No access recorded.', columns: [{ label: 'Action', key: 'action' }, { label: 'By', key: 'userName' }, { label: 'Note', key: 'note' }, { label: 'When', render: (l) => U.fromNow(l.at) }], rows: S.filter('document_access_logs', (l) => l.documentId === d.id).sort((a, b) => (a.at < b.at ? 1 : -1)) }) }),
      ].map(PG.str).join(''))}</div><aside class="stack aside">${raw([
        UI.card({ title: 'Sharing', icon: 'link', body: h`<div class="stack"><p class="small">Share links are demo-only and expire after the selected period.</p>${links.length ? raw(h`<div class="list">${raw(links.map((l) => { const shareUrl = `${location.href.split('#')[0]}#/documents/${d.id}?share=${encodeURIComponent(l.token)}`; return h`<div class="list-row">${ic('link', 16)}<div class="list-row-main"><b>Demo sharing link</b><span class="small muted">for ${PG.userName(l.issuedTo)} · expires ${U.fmtDateTime(l.expiresAt)}</span></div>${raw(UI.btn({ label: 'Copy link', icon: 'share-2', size: 'sm', variant: 'ghost', onClick: () => UI.copy(shareUrl, 'Demo share link copied') }).__raw)}</div>`; }).join(''))}</div>`) : raw('<p class="small muted">No active links.</p>')}${raw(UI.btn({ label: 'Create a 1-hour link (demo)', icon: 'link', variant: 'ghost', onClick: () => { S.insert('signed_links', { __prefix: 'SGN', documentId: d.id, token: U.randomHex(8), issuedTo: user.id, issuedBy: user.id, expiresAt: new Date(Date.now() + 3600000).toISOString(), usedAt: null }); IRL.toast.ok('Demo sharing link created'); R.refresh({ keepScroll: true }); } }))}</div> `}),
        UI.card({ title: 'Danger zone', icon: 'trash', body: h`<div class="stack"><p class="small">Soft delete keeps the file recoverable by administrators and records who deleted it.</p>${d.deletedAt ? raw('<p class="small muted">This document is deleted.</p>') : raw(UI.btn({ label: 'Delete document', icon: 'trash', variant: 'danger', block: true, onClick: () => UI.confirm({ title: 'Delete this document?', message: 'Access levels and logs are kept; the file is soft-deleted.', okLabel: 'Delete' }).then((ok) => { if (!ok) return; S.remove('documents', d.id, { soft: true }); IRL.audit.log('document.delete', d.id, d.id); IRL.toast.ok('Document deleted'); R.go('/documents'); }) }))}</div> `}),
      ].map(PG.str).join(''))}</aside></div></div>`);
      return root;
    },
  });
})();
