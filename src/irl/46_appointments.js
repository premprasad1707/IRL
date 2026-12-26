/* ===================== IRL PAGES (6): Appointment Center — 17-field request, workflow, slots =====================
   Appointments exist only with demo organizations that have a verified IRL profile. Public listings point to
   their official channels instead. Nine transactional email templates drive the notifications (outbox mode). */
(() => {
  const h = U.h, raw = U.raw, esc = U.esc, ic = PG.ic;
  const PURPOSES = ['Technical discussion', 'Project presentation', 'Funding discussion', 'Collaboration proposal', 'Other'];
  const TIMES = []; for (let hh = 9; hh <= 17; hh++) for (const mm of ['00', '30']) TIMES.push(`${String(hh).padStart(2, '0')}:${mm}`);
  const OUTCOMES = ['More Information Required', 'Rejected', 'Cancelled', 'Rescheduled'];
  const repOrgs = (user) => {
    if (user && user.roles.includes('admin')) return S.filter('organizations', (o) => !o.deletedAt && o.verified && o.listing !== 'public-info');
    const ids = new Set([user.orgId, ...S.filter('org_members', (m) => m.userId === user.id && (m.canAppointments || m.role === 'manager')).map((m) => m.orgId)].filter(Boolean));
    return [...ids].map((id) => S.get('organizations', id)).filter((o) => o && !o.deletedAt && o.verified);
  };
  const notifyReps = (orgId, title, body, link) => {
    const ids = new Set([S.get('organizations', orgId).ownerId, ...S.filter('org_members', (m) => m.orgId === orgId && m.canAppointments).map((m) => m.userId)]);
    N.push([...ids].filter(Boolean), { title, body, type: 'info', link, refType: 'appointment' });
  };
  const apptMail = (a, key, extra = {}) => { const org = PG.org(a.targetOrganizationId) || {}; PG.email(a.contactEmail, key, Object.assign({ id: a.id, name: a.innovatorName, org: org.name || 'the organization', project: a.projectName, date: a.confirmedDate || a.preferredDate, time: a.confirmedTime || a.preferredTime, mode: a.meetingType || a.mode, purpose: a.purpose, link: a.onlineLink, note: a.reviewNote }, extra)); };
  const addHistory = (a, entry) => { const row = S.update('appointments', a.id, { history: [...(a.history || []), entry], updatedAt: U.nowISO() }); S.insert('appointment_history', { __prefix: 'APH', appointmentId: a.id, fromStatus: entry.from, toStatus: entry.to, by: entry.by, note: entry.note, at: entry.at }); return row; };

  /* ---------- the 17-field request form ---------- */
  const apptFormPage = (user, existing) => {
    const isEdit = !!existing;
    const q = R.query();
    const myProjects = PG.myProjects(user);
    const orgOpts = S.filter('organizations', (o) => !o.deletedAt && o.verified && o.listing !== 'public-info').map((o) => ({ value: o.id, label: `${o.name} · ${o.type}` }));
    const pre = existing ? {} : {};
    if (!isEdit && q.project) { const pr = PG.project(q.project); if (pr && isTeamLike(user, pr)) { pre.projectId = pr.id; pre.projectName = pr.title; pre.problemSolved = pr.problem; pre.innovationDescription = pr.solution; pre.presentation = '1. Problem 2. Solution 3. Prototype and results 4. What we are asking for'; } }
    if (!isEdit && q.org) pre.targetOrganizationId = q.org;
    function isTeamLike(u, pr) { return pr.ownerId === u.id || (pr.collaborators || []).some((c) => c.userId === u.id); }
    const F = UI.form([
      { name: 'projectName', label: '1 · Project name', required: true, maxLength: 160, span: true },
      { name: 'projectId', label: '2 · Project ID (if published on IRL)', type: 'select', options: myProjects.map((p) => ({ value: p.id, label: `${p.title} (${p.id})` })), hint: 'Optional — linking the project lets the organization see the full profile.' },
      { name: 'innovatorName', label: '3 · Innovator name', required: true, maxLength: 90 },
      { name: 'contactEmail', label: '4 · Contact email', type: 'email', required: true },
      { name: 'contactPhone', label: '5 · Contact phone', type: 'tel', required: true, loose: true },
      { name: 'problemSolved', label: '6 · Problem being solved', type: 'textarea', required: true, minLength: 30, rows: 3, span: true },
      { name: 'innovationDescription', label: '7 · Innovation description', type: 'textarea', required: true, minLength: 30, rows: 3, span: true },
      { name: 'targetOrganizationId', label: '8 · Target organization', type: 'select', required: true, options: orgOpts, hint: 'Appointments can be requested only with verified IRL organizations. Public listings are contacted through their official channels.' },
      { name: 'department', label: '9 · Department / programme', required: true, maxLength: 90 },
      { name: 'representative', label: '10 · Authorized representative (if known)', maxLength: 90, hint: 'Optional.' },
      { name: 'purpose', label: '11 · Appointment purpose', type: 'select', required: true, options: PURPOSES.map((p) => ({ value: p, label: p })) },
      { name: 'preferredDate', label: '12 · Preferred date', type: 'date', required: true, minDate: U.dateInput() },
      { name: 'preferredTime', label: '13 · Preferred time', type: 'select', required: true, options: TIMES.map((t) => ({ value: t, label: t })) },
      { name: 'meetingType', label: '14 · Meeting type', type: 'radio', required: true, vertical: true, options: [{ value: 'Online', label: 'Online — a meeting link is issued when scheduled' }, { value: 'Offline', label: 'Offline — at the organization premises' }] },
      { name: 'message', label: '15 · Message to the organization', type: 'textarea', rows: 3, span: true },
      { name: 'presentation', label: '16 · Project presentation outline', type: 'textarea', required: true, minLength: 10, rows: 3, span: true, placeholder: 'Numbered outline of what you will present.' },
      { name: 'documents', label: '17 · Supporting documents', type: 'files', multiple: true, maxFiles: 6, span: true },
      { name: 'alternativeDates', label: 'Alternative dates (one per line, YYYY-MM-DD)', type: 'textarea', rows: 2, span: true },
    ], { values: Object.assign({ innovatorName: user.name, contactEmail: user.email, contactPhone: user.phone || '' }, pre, existing ? Object.assign({}, existing, { alternativeDates: (existing.alternativeDates || []).join('\n'), documents: existing.documents || [] }) : {}), cols: 2 });
    const head = UI.pageHead({ title: isEdit ? 'Edit appointment request' : 'Request an appointment', sub: 'All 17 IRL appointment fields. Requests are reviewed by organization representatives before anything is confirmed — nothing is automatic.', icon: 'calendar-days', crumbs: [{ label: 'Appointment Center', href: '/appointments' }, { label: isEdit ? 'Edit' : 'New request' }] });
    const root = PG.node(h`<div class="stack narrow-xl">${head}<div class="glass card"><div class="form-host"></div><div class="row form-actions"></div></div><p class="small muted">${ic('info', 14)} A unique request ID is issued on save. Email confirmations are saved as previews in demo mode.</p></div>`);
    root.querySelector('.form-host').replaceWith(F.el);
    const acts = root.querySelector('.form-actions');
    const collect = () => { const v = F.values(); return Object.assign({}, v, { alternativeDates: String(v.alternativeDates || '').split('\n').map((x) => x.trim()).filter(Boolean), documents: F.state.documents || [] }); };
    const save = ({ draft }) => {
      const v = collect();
      let row;
      if (existing) row = S.update('appointments', existing.id, Object.assign(v, { status: draft ? 'Draft' : 'Submitted' }));
      else row = S.insert('appointments', Object.assign(v, { __prefix: 'APT', userId: user.id, status: draft ? 'Draft' : 'Submitted', reviewNote: '', confirmedDate: null, confirmedTime: null, onlineLink: '', reminderSent: false, followUp: null, slotId: null, mode: (v.meetingType || 'Online').toLowerCase(), meetingLink: '', location: '', demo: false, documents: v.documents }));
      if (!draft) {
        addHistory(Object.assign({}, existing || row, { id: row.id, history: existing ? existing.history : [] }), { at: U.nowISO(), by: user.id, from: existing ? existing.status : 'Draft', to: 'Submitted', note: existing ? 'Request edited and resubmitted' : 'Request submitted' });
        apptMail(row, 'appt.received');
        notifyReps(row.targetOrganizationId, existing ? 'Appointment request resubmitted' : 'New appointment request', `${row.projectName} · ${row.purpose} · ${U.fmtDate(row.preferredDate)} ${row.preferredTime}`, '/appointments/' + row.id);
        IRL.audit.log('appointment.submit', `${row.id} to ${row.targetOrganizationId}`, row.id);
        IRL.activity.record('appointment.create', row.id);
      }
      return row;
    };
    acts.append(
      PG.node(UI.btn({ label: isEdit ? 'Save changes' : 'Submit request', icon: 'send', onClick: () => { if (!F.validate()) return; const row = save({ draft: false }); IRL.toast.ok('Request submitted — the organization reviews it'); R.go('/appointments/' + row.id); } }).__raw),
      PG.node(UI.btn({ label: 'Save as draft', icon: 'pencil', variant: 'soft', onClick: () => { const row = save({ draft: true }); IRL.toast.ok('Draft saved'); R.go('/appointments/' + row.id); } }).__raw),
      PG.node(UI.btn({ label: 'Cancel', variant: 'ghost', href: existing ? '/appointments/' + existing.id : '/appointments' }).__raw),
    );
    return root;
  };
  R.add({ path: '/appointments/new', access: 'user', title: 'Request appointment', skeleton: 3, render: ({ user }) => apptFormPage(user, null) });

  /* ---------- list ---------- */
  R.add({
    path: '/appointments', access: 'user', title: 'Appointment Center', skeleton: 3,
    render: ({ user, query }) => {
      const view = query.view === 'incoming' ? 'incoming' : 'mine';
      const mine = S.filter('appointments', (a) => a.userId === user.id).sort((a, b) => (String(a.updatedAt) < String(b.updatedAt) ? 1 : -1));
      const orgIds = repOrgs(user).map((o) => o.id);
      const incoming = orgIds.length ? S.filter('appointments', (a) => orgIds.includes(a.targetOrganizationId)).sort((a, b) => (String(a.updatedAt) < String(b.updatedAt) ? 1 : -1)) : [];
      const rows = view === 'incoming' ? incoming : mine;
      const pg = PG.paged(rows, query, { size: 10 });
      const table = UI.table({ minWidth: 760, caption: 'Appointment requests', empty: view === 'incoming' ? 'No requests for your organizations yet.' : 'No appointment requests yet — request one from a project or organization page.', columns: [
        { label: 'Request', render: (a) => h`<a href="${R.href('/appointments/' + a.id)}"><b>${a.projectName}</b></a><div class="small muted">${a.id} · ${PG.org(a.targetOrganizationId) ? PG.org(a.targetOrganizationId).name : '—'}</div>` },
        { label: 'Purpose', render: (a) => esc(a.purpose) },
        { label: 'Preferred', render: (a) => h`<span class="small">${U.fmtDate(a.preferredDate)} ${a.preferredTime}</span>` },
        { label: 'Status', render: (a) => UI.statusPill(a.status) },
        { label: 'Updated', render: (a) => U.fromNow(a.updatedAt) },
      ], rows: pg.slice });
      const tabs = UI.tabs([{ id: 'mine', label: 'My requests', count: mine.length, href: R.href('/appointments', { view: null }) }, ...(orgIds.length ? [{ id: 'incoming', label: 'Requests to my organizations', count: incoming.filter((a) => ['Submitted', 'Under Review', 'More Information Required'].includes(a.status)).length, href: R.href('/appointments', { view: 'incoming' }) }] : [])], view);
      const root = PG.node(h`<div class="stack">${UI.pageHead({ title: 'Appointment Center', sub: 'Request meetings with verified organizations, track the review workflow and keep the history of every decision.', icon: 'calendar-days', actions: UI.btn({ label: 'New request', icon: 'circle-plus', size: 'sm', href: '/appointments/new' }).__raw })}${tabs}${table}${PG.pager(pg)}${PG.statGrid([{ value: mine.filter((a) => ['Scheduled', 'Confirmed'].includes(a.status)).length, label: 'Upcoming', icon: 'calendar-days' }, { value: mine.filter((a) => a.status === 'Completed').length, label: 'Completed', icon: 'circle-check' }, { value: mine.filter((a) => ['Submitted', 'Under Review'].includes(a.status)).length, label: 'Awaiting review', icon: 'search' }, { value: mine.filter((a) => a.status === 'More Information Required').length, label: 'Info required', icon: 'circle-alert' }])}</div>`);
      PG.bindPager(root);
      return root;
    },
  });

  /* ---------- slot manager ---------- */
  R.add({
    path: '/appointments/slots', access: 'user', perm: 'appointment.slots', forbiddenHint: 'Slot configuration belongs to organization representatives.', title: 'Appointment slots', skeleton: 2,
    render: ({ user, query }) => {
      const orgs = repOrgs(user);
      if (!orgs.length) return PG.gone('No organization to configure', 'Slot configuration belongs to verified organization representatives.');
      const orgId = orgs.some((o) => o.id === query.org) ? query.org : orgs[0].id;
      const date = /^\d{4}-\d{2}-\d{2}$/.test(query.date || '') ? query.date : U.dateInput(U.addDays(new Date(), 1));
      const rows = S.filter('appointment_slots', (s) => s.orgId === orgId && s.date === date).sort((a, b) => (a.start > b.start ? 1 : -1));
      const table = UI.table({ minWidth: 560, caption: 'Slots', empty: 'No slots on this date yet.', columns: [
        { label: 'Time', render: (s) => h`<b>${s.start}–${s.end}</b>` },
        { label: 'Mode', render: (s) => esc(s.mode + (s.location ? ' · ' + s.location : '')) },
        { label: 'Status', render: (s) => UI.statusPill(s.status === 'open' ? 'Approved' : s.status === 'booked' ? 'Scheduled' : 'Cancelled', s.status) },
        { label: 'Appointment', render: (s) => (s.appointmentId ? h`<a href="${R.href('/appointments/' + s.appointmentId)}">${s.appointmentId}</a>` : '—') },
        { label: '', render: (s) => raw((s.status === 'open'
          ? UI.btn({ label: 'Block', icon: 'ban', size: 'sm', variant: 'ghost', onClick: () => { S.update('appointment_slots', s.id, { status: 'blocked' }); R.refresh({ keepScroll: true }); } }).__raw + UI.btn({ label: 'Delete', icon: 'trash', size: 'sm', variant: 'danger', onClick: () => { S.remove('appointment_slots', s.id); IRL.audit.log('slot.delete', `${s.id} deleted`, orgId); R.refresh({ keepScroll: true }); } }).__raw
          : s.status === 'blocked' ? UI.btn({ label: 'Reopen', icon: 'rotate-ccw', size: 'sm', variant: 'ghost', onClick: () => { S.update('appointment_slots', s.id, { status: 'open' }); R.refresh({ keepScroll: true }); } }).__raw : '') ) },
      ], rows });
      const root = PG.node(h`<div class="stack">${UI.pageHead({ title: 'Appointment slots', sub: 'Open bookable slots for your organization. Requests can be confirmed against a slot; double bookings are blocked.', icon: 'calendar-days', crumbs: [{ label: 'Appointment Center', href: '/appointments' }, { label: 'Slots' }] })}<div class="chip-row scroll">${raw(orgs.map((o) => `<a class="chip${o.id === orgId ? ' on' : ''}" href="${R.href('/appointments/slots', { org: o.id, date })}">${U.esc(o.name)}</a>`).join(''))}</div><div class="filters"><label class="search" style="max-width:230px"><span class="sr-only">Date</span>${ic('calendar-days', 15)}<input id="slot-date" type="date" value="${date}"></label></div>${table}<div class="glass card"><h3 class="card-title">${ic('circle-plus', 18)} Add a slot</h3><div class="form-host"></div></div></div>`);
      root.querySelector('#slot-date').addEventListener('change', (e) => R.setQuery({ date: e.target.value || null }, { replace: true }));
      const F = UI.form([
        { name: 'start', label: 'Start', type: 'select', required: true, options: TIMES.map((t) => ({ value: t, label: t })) },
        { name: 'end', label: 'End', type: 'select', required: true, options: TIMES.map((t) => ({ value: t, label: t })) },
        { name: 'mode', label: 'Mode', type: 'select', required: true, options: [{ value: 'online', label: 'Online' }, { value: 'offline', label: 'Offline' }] },
        { name: 'location', label: 'Location (offline)', placeholder: 'Office address (sample)' },
      ], { cols: 4 });
      root.querySelector('.form-host').replaceWith(F.el);
      const addBtn = PG.node(UI.btn({ label: 'Add slot', icon: 'circle-plus', onClick: () => F.submit() }).__raw);
      F.el.appendChild(addBtn);
      F.onSubmit((vals) => {
        if (vals.end <= vals.start) { F.setError('end', 'The end time must be after the start time.'); return; }
        const clash = S.find('appointment_slots', (s) => s.orgId === orgId && s.date === date && s.start === vals.start && s.status !== 'blocked');
        if (clash) { F.setError('start', 'A slot already exists at this time.'); return; }
        S.insert('appointment_slots', { __prefix: 'SLOT', orgId, date, start: vals.start, end: vals.end, mode: vals.mode, location: vals.location || '', status: 'open', appointmentId: null, createdBy: user.id });
        IRL.audit.log('slot.create', `Slot ${vals.start}–${vals.end} on ${date}`, orgId);
        IRL.toast.ok('Slot added'); R.refresh({ keepScroll: true });
      });
      return root;
    },
  });

  /* ---------- appointment detail with the full workflow ---------- */
  R.add({
    path: '/appointments/:id', access: 'user', title: 'Appointment', skeleton: 4,
    render: ({ user, params }) => {
      const a = S.get('appointments', params.id);
      const org = a ? PG.org(a.targetOrganizationId) : null;
      const isRequester = !!a && a.userId === user.id;
      const canReview = !!a && (user.roles.includes('admin') || (org && (org.ownerId === user.id || S.filter('org_members', (m) => m.orgId === org.id && m.userId === user.id && m.canAppointments).length > 0)));
      if (!a || (a.userId !== user.id && !canReview)) return PG.gone('Appointment not available', 'This request does not exist, or it belongs to another member.', { actions: raw(UI.btn({ label: 'Appointment Center', href: '/appointments' })) });
      const docs = a.documents || [];
      const docRows = docs.map((d, i) => h`<div class="list-row doc-row">${ic(PG.extIcon(d.ext), 18)}<div class="list-row-main"><b>${d.name}</b></div>${raw(UI.btn({ label: 'Open', size: 'sm', variant: 'ghost', icon: 'external-link', onClick: () => PG.previewItem(d, 'Supporting document') }).__raw)}</div>`).join('');
      const timeline = (a.history || []).map((e) => ({ at: e.at, title: `${e.from || '—'} → ${e.to}`, text: e.note, by: PG.userName(e.by) }));
      const main = [
        UI.card({ title: 'Request details (17 fields)', icon: 'list-checks', body: UI.kv([
          ['Project name', a.projectName], ['Project ID', a.projectId ? raw(h`<a href="${R.href('/projects/' + a.projectId)}">${a.projectId}</a>`) : '—'],
          ['Innovator name', a.innovatorName], ['Contact email', a.contactEmail], ['Contact phone', a.contactPhone],
          ['Problem being solved', raw(h`<span class="pre-line">${a.problemSolved}</span>`)], ['Innovation description', raw(h`<span class="pre-line">${a.innovationDescription}</span>`)],
          ['Target organization', raw(h`<a href="${R.href('/organizations/' + a.targetOrganizationId)}">${org ? org.name : a.targetOrganizationId}</a>`)],
          ['Department / programme', a.department], ['Authorized representative', a.representative || '—'],
          ['Purpose', a.purpose], ['Preferred date', U.fmtDate(a.preferredDate)], ['Preferred time', a.preferredTime],
          ['Meeting type', a.meetingType], ['Message', raw(h`<span class="pre-line">${a.message || '—'}</span>`)],
          ['Presentation outline', raw(h`<span class="pre-line">${a.presentation || '—'}</span>`)],
          ['Supporting documents', docs.length ? String(docs.length) + ' file(s)' : 'None'],
          ['Alternative dates', (a.alternativeDates || []).length ? a.alternativeDates.map((d) => U.fmtDate(d)).join(', ') : '—'],
          ['Reference ID', raw(h`<b>${a.id}</b>`)],
        ]) }),
        docs.length ? UI.card({ title: 'Supporting documents', icon: 'file', body: raw(h`<div class="list">${raw(docRows)}</div>`) }) : '',
        UI.card({ title: 'History', icon: 'git-branch', body: UI.timeline(timeline) }),
      ].filter(Boolean);
      const aside = [
        UI.card({ title: 'Status', icon: 'info', body: UI.kv([['Status', UI.statusPill(a.status)], ['Confirmed slot', a.confirmedDate ? `${U.fmtDate(a.confirmedDate)} · ${a.confirmedTime || ''}` : '—'], ['Meeting link', U.safeUrl(a.onlineLink) ? raw(h`<a href="${U.safeUrl(a.onlineLink)}" target="_blank" rel="noopener noreferrer">join link</a>`) : (a.location || '—')], ['Review note', raw(h`<span class="pre-line">${a.reviewNote || '—'}</span>`) ]]) }),
        UI.card({ title: 'Actions', icon: 'sliders-horizontal', body: h`<div class="stack">${raw([
          canReview ? UI.btn({ label: 'Review and decide', icon: 'list-checks', block: true, onClick: () => reviewModal(a) }).__raw : '',
          isRequester && a.status === 'More Information Required' ? UI.btn({ label: 'Add the requested information', icon: 'reply', variant: 'soft', block: true, onClick: () => infoModal(a) }).__raw : '',
          isRequester && a.status === 'Completed' ? UI.btn({ label: 'Send follow-up', icon: 'send', variant: 'soft', block: true, onClick: () => followUpModal(a) }).__raw : '',
          isRequester && !['Closed', 'Cancelled', 'Completed', 'Rejected'].includes(a.status) ? UI.btn({ label: 'Cancel request', icon: 'circle-x', variant: 'danger', block: true, onClick: () => cancelAppt(a) }).__raw : '',
          canReview && a.status === 'Scheduled' ? UI.btn({ label: 'Send reminder email', icon: 'bell', variant: 'ghost', block: true, onClick: () => { apptMail(a, 'appt.reminder'); S.update('appointments', a.id, { reminderSent: true }); IRL.toast.ok('Reminder is ready in your messages.'); R.refresh({ keepScroll: true }); } }).__raw : '',
          UI.btn({ label: 'Download details (.txt)', icon: 'download', variant: 'ghost', block: true, onClick: () => U.download(`${a.id}-details.txt`, apptText(a), 'text/plain;charset=utf-8') }).__raw,
        ].filter(Boolean).join(''))}</div>` }),
        UI.card({ title: 'Workflow', icon: 'git-branch', body: h`<div class="stack">${raw(UI.stepper(PG.APPT_FLOW, Math.max(0, PG.APPT_FLOW.indexOf(a.status))))}<p class="small muted">Every transition is recorded in the history and shown in-app.</p></div>` }),
      ].filter(Boolean);

      function apptText(a2) {
        return ['IRL – Innovative Research Lab | Appointment request ' + a2.id, 'Status: ' + a2.status, '', 'Project name: ' + a2.projectName, 'Project ID: ' + (a2.projectId || '—'), 'Innovator: ' + a2.innovatorName, 'Contact: ' + a2.contactEmail + ' · ' + a2.contactPhone, 'Organization: ' + (org ? org.name : '—'), 'Department: ' + a2.department, 'Representative: ' + (a2.representative || '—'), 'Purpose: ' + a2.purpose, 'Preferred: ' + U.fmtDate(a2.preferredDate) + ' at ' + a2.preferredTime + ' (' + a2.meetingType + ')', 'Confirmed: ' + (a2.confirmedDate ? U.fmtDate(a2.confirmedDate) + ' at ' + a2.confirmedTime : '—'), 'Meeting: ' + (a2.onlineLink || a2.location || '—'), '', 'Problem being solved:', a2.problemSolved, '', 'Innovation description:', a2.innovationDescription, '', 'Message:', a2.message || '—', '', 'Presentation outline:', a2.presentation || '—', '', 'History:', ...(a2.history || []).map((e2) => `- ${U.fmtDateTime(e2.at)} ${e2.from || '—'} → ${e2.to}${e2.note ? ': ' + e2.note : ''}`), '', 'IRL is an independent platform, not an official government portal.'].join('\n');
      }
      function transition(a2, to, note, extra = {}) {
        const entry = { at: U.nowISO(), by: user.id, from: a2.status, to, note: note || '' };
        addHistory(a2, entry);
        const updated = S.update('appointments', a2.id, Object.assign({ reviewNote: note || a2.reviewNote }, extra)) || a2;
        const keys = { 'Under Review': 'appt.under-review', Confirmed: 'appt.approved', Scheduled: 'appt.approved', Rejected: 'appt.rejected', Cancelled: 'appt.cancelled', Rescheduled: 'appt.rescheduled', 'More Information Required': 'appt.info' };
        if (keys[to]) apptMail(updated, keys[to], { note });
        N.push([a2.userId].filter((id) => id !== user.id), { title: `Appointment ${a2.id}: ${to}`, body: note || `Status changed to ${to}.`, type: to === 'Rejected' || to === 'More Information Required' ? 'warn' : 'success', link: '/appointments/' + a2.id, refType: 'appointment', refId: a2.id });
        IRL.audit.log('appointment.status', `${a2.id} ${a2.status} → ${to}`, a2.id);
        IRL.toast.ok(`Request marked ${to}`); R.refresh({ keepScroll: true });
      }
      function cancelAppt(a2) { UI.confirm({ title: 'Cancel this request?', message: 'The organization is notified and the slot is released.', okLabel: 'Cancel request' }).then((ok) => { if (!ok) return; if (a2.slotId) { const s = S.get('appointment_slots', a2.slotId); if (s) S.update('appointment_slots', s.id, { status: 'open', appointmentId: null }); } transition(a2, 'Cancelled', 'Cancelled by the requester'); }); }
      function followUpModal(a2) {
        PG.modalForm({ title: 'Follow-up', submitLabel: 'Record follow-up', cols: 1, fields: [{ name: 'note', label: 'Follow-up note', type: 'textarea', required: true, minLength: 10, rows: 4, span: true, placeholder: 'What was agreed, what you sent, what happens next.' }], onSubmit: (vals, F2, m) => {
          transition(a2, 'Follow-up', vals.note, { followUp: { at: U.nowISO(), by: user.id, note: vals.note } });
          apptMail(a2, 'appt.followup', { note: vals.note });
          m.close();
        } });
      }
      function infoModal(a2) {
        PG.modalForm({ title: 'Add the requested information', submitLabel: 'Resubmit', cols: 1, fields: [{ name: 'note', label: 'Reply to the organization', type: 'textarea', required: true, minLength: 10, rows: 4, span: true }, { name: 'documents', label: 'Attach documents', type: 'files', multiple: true, maxFiles: 6, span: true }], onSubmit: (vals, F2, m) => {
          const merged = (a2.documents || []).concat(vals.documents || []);
          transition(a2, 'Under Review', vals.note, { documents: merged });
          notifyReps(a2.targetOrganizationId, 'Information added', `${a2.id}: ${vals.note.slice(0, 80)}`, '/appointments/' + a2.id);
          m.close();
        } });
      }
      function reviewModal(a2) {
        const openSlots = S.filter('appointment_slots', (s) => s.orgId === a2.targetOrganizationId && s.status === 'open').sort((x, y) => (x.date > y.date ? 1 : -1)).slice(0, 12);
        const slotOpts = openSlots.map((s) => ({ value: s.id, label: `${U.fmtDate(s.date)} · ${s.start}–${s.end} (${s.mode}${s.location ? ' · ' + s.location : ''})` }));
        const F = UI.form([
          { name: 'action', label: 'Decision', type: 'radio', required: true, vertical: true, value: 'review', options: [
            { value: 'review', label: 'Start review' }, { value: 'confirm', label: 'Confirm — pick a date, time and slot below' },
            { value: 'info', label: 'Ask for additional information' }, { value: 'reject', label: 'Reject' }, { value: 'reschedule', label: 'Reschedule a confirmed appointment' }] },
          { name: 'slotId', label: 'Open slot', type: 'select', when: (st) => st.action === 'confirm', options: [{ value: '', label: 'No public slot — set a custom time below' }].concat(slotOpts) },
          { name: 'cdate', label: 'Confirmed date', type: 'date', minDate: U.dateInput(), when: (st) => st.action === 'confirm' || st.action === 'reschedule' },
          { name: 'ctime', label: 'Confirmed time', type: 'select', when: (st) => st.action === 'confirm' || st.action === 'reschedule', options: TIMES.map((t) => ({ value: t, label: t })) },
          { name: 'link', label: 'Meeting link (online)', when: (st) => (st.action === 'confirm' || st.action === 'reschedule') && a2.meetingType === 'Online', placeholder: 'https://…', value: a2.onlineLink || '' },
          { name: 'note', label: 'Note to the innovator', type: 'textarea', rows: 3, span: true },
        ], { cols: 1, values: { cdate: a2.confirmedDate || a2.preferredDate, ctime: a2.confirmedTime || a2.preferredTime } });
        let m;
        m = UI.modal({ title: `Review ${a2.id} — ${a2.projectName}`, wide: true, body: '', actions: UI.btn({ label: 'Cancel', variant: 'ghost', onClick: () => m.close() }).__raw + UI.btn({ label: 'Save decision', icon: 'check', onClick: () => F.submit() }).__raw });
        m.body.appendChild(F.el);
        F.onSubmit((vals) => {
          const st = F.state;
          if (vals.action === 'confirm') {
            if (!st.slotId && !st.cdate) { F.setError('cdate', 'Pick a slot or set a custom date.'); return; }
            let slot = st.slotId ? S.get('appointment_slots', st.slotId) : null;
            if (slot && slot.status !== 'open') { F.setError('slotId', 'That slot is no longer open.'); return; }
            const date = slot ? slot.date : st.cdate, time = slot ? slot.start : st.ctime;
            const clash = S.find('appointments', (x) => x.id !== a2.id && x.targetOrganizationId === a2.targetOrganizationId && ['Confirmed', 'Scheduled'].includes(x.status) && ((x.slotId && slot && x.slotId === slot.id) || (!slot && x.confirmedDate === date && x.confirmedTime === time)));
            if (clash) { F.setError('ctime', 'That time is already booked for this organization.'); return; }
            if (slot) S.update('appointment_slots', slot.id, { status: 'booked', appointmentId: a2.id });
            transition(a2, 'Confirmed', vals.note || 'Confirmed', { confirmedDate: date, confirmedTime: time, slotId: slot ? slot.id : null, onlineLink: vals.link || a2.onlineLink || '', reviewNote: vals.note || '' });
            m.close(); return;
          }
          const map = { review: 'Under Review', info: 'More Information Required', reject: 'Rejected', reschedule: 'Rescheduled' };
          const to = map[vals.action];
          if (!to) { F.setError('action', 'Choose a decision.'); return; }
          if (['info', 'reject', 'reschedule'].includes(vals.action) && !String(vals.note || '').trim()) { F.setError('note', 'Write a note explaining the decision.'); return; }
          const extra = vals.action === 'reschedule' ? { confirmedDate: st.cdate || a2.preferredDate, confirmedTime: st.ctime || a2.preferredTime, onlineLink: vals.link || a2.onlineLink || '', slotId: null } : {};
          if (vals.action === 'reschedule' && a2.slotId) { const oldSlot = S.get('appointment_slots', a2.slotId); if (oldSlot) S.update('appointment_slots', oldSlot.id, { status: 'open', appointmentId: null }); }
          transition(a2, to, vals.note, extra);
          m.close();
        });
      }
      const root = PG.node(h`<div class="stack">${UI.pageHead({ title: a.projectName || ('Appointment ' + a.id), sub: `${org ? org.name : a.targetOrganizationId} · ${a.id}`, kicker: UI.statusPill(a.status), icon: 'calendar-days', crumbs: [{ label: 'Appointments', href: '/appointments' }], actions: UI.btn({ label: 'Back', variant: 'ghost', size: 'sm', href: '/appointments' }).__raw })}<div class="split"><div class="stack">${raw(main.map(PG.str).join(''))}</div><aside class="stack aside">${raw(aside.map(PG.str).join(''))}</aside></div></div>`);
      return root;
    },
  });

  R.add({ path: '/appointments/:id/edit', access: 'user', title: 'Edit appointment', skeleton: 3, render: ({ user, params }) => { const a = S.get('appointments', params.id); if (!a || a.userId !== user.id || !['Draft', 'Submitted'].includes(a.status)) return PG.gone('This request cannot be edited', 'Only the requester can edit a draft or freshly submitted request.'); return apptFormPage(user, a); } });
})();
