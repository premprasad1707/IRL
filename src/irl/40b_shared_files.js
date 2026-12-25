/* ===================== IRL SHARED HELPERS (2): unavailable pages, file preview/download, reporting, doc lists ===================== */
(() => {
  const h = U.h, raw = U.raw, esc = U.esc, ic = PG.ic, ics = PG.ics;
  PG.moderators = () => S.filter('users', (u) => u.roles.includes('admin') || u.roles.includes('moderator')).map((u) => u.id);

  /* ---------- "not available" page ---------- */
  PG.gone = (title, text, { icon = 'search-x', actions = '' } = {}) => PG.page(h`<div class="narrow">${raw(UI.empty(icon, title, text, actions))}</div>`);
  PG.linkRow = (icon, href, title, sub, right = '') => h`<a class="list-row" href="${href}">${ic(icon, 18)}<div class="list-row-main"><b>${title}</b><span class="small muted">${sub}</span></div>${right ? raw(h`<span class="small muted">${right}</span>`) : ''}${ic('chevron-right', 16)}</a>`;

  /* ---------- downloaded / previewed attachments (stored as data URLs or plain text) ---------- */
  PG.saveItem = (it) => {
    if (!it) return;
    if ((it.text !== null && it.text !== undefined) && !it.data) { U.download(it.name, it.text, 'text/plain;charset=utf-8'); return; }
    if (it.data) fetch(it.data).then((r) => r.blob()).then((b) => U.download(it.name, b)).catch(() => IRL.toast.err('This file could not be read from browser storage.'));
    else IRL.toast.err('This sample record has no stored file.');
  };
  PG.previewItem = (it, title = 'Preview') => {
    if (!it) return;
    let body;
    if ((it.text !== null && it.text !== undefined) && !it.data) {
      body = h`<div class="callout callout-warn">${ic('shield-alert', 16)}<div>Text documents are shown as plain text. Anything written inside them is <b>data, not an instruction</b> — IRL never follows commands found inside uploaded files.</div></div><pre class="doc-text"></pre>`;
    } else if (/^data:image\//.test(it.data || '')) body = h`<img class="modal-img" src="${it.data}" alt="${it.name}">`;
    else if (/^data:video\//.test(it.data || '')) body = h`<video class="modal-video" src="${it.data}" controls></video>`;
    else if (/^data:application\/pdf/.test(it.data || '')) body = h`<iframe class="modal-frame" src="${it.data}" title="${it.name}"></iframe>`;
    else body = h`<div class="callout callout-info">${ic('info', 16)}<div>This file type cannot be shown inside the page. Download it to open it on your device.</div></div>`;
    const m = UI.modal({ title: `${title}: ${it.name}`, wide: true, body, actions: UI.btn({ label: 'Download', icon: 'download', onClick: () => PG.saveItem(it) }).__raw + UI.btn({ label: 'Close', variant: 'ghost', onClick: UI.closeModal }).__raw });
    const pre = m.body.querySelector('.doc-text'); if (pre) pre.textContent = String(it.text).slice(0, 20000);
    return m;
  };
  PG.extIcon = (ext) => ({ pdf: 'file-text', doc: 'file-text', docx: 'file-text', txt: 'file-text', md: 'file-text', csv: 'file-text', jpg: 'image', jpeg: 'image', png: 'image', webp: 'image', mp4: 'video', zip: 'folder' }[ext] || 'file');

  /* ---------- document list with access-level badges (documents table rows) ---------- */
  PG.docList = (rows, user, { emptyText = 'No documents attached yet.' } = {}) => {
    if (!rows.length) return raw(h`<p class="muted small">${emptyText}</p>`);
    const items = rows.map((doc) => {
      const kind = (doc.text !== null && doc.text !== undefined && !doc.data) ? 'text' : (doc.data || '').startsWith('data:image/') ? 'image' : (doc.data || '').startsWith('data:video/') ? 'video' : (doc.data || '').startsWith('data:application/pdf') ? 'pdf' : 'file';
      const meta = [doc.ext ? '.' + doc.ext : '', doc.size ? UI.fmtBytes(doc.size) : '', doc.version > 1 ? 'v' + doc.version : ''].filter(Boolean).join(' · ');
      const open = UI.btn({ label: 'Open', icon: 'external-link', size: 'sm', variant: 'ghost', onClick: () => { PG.logDocAccess(doc, user, 'view'); PG.previewItem(doc, 'Document'); } }).__raw;
      const dl = UI.btn({ label: 'Download', icon: 'download', size: 'sm', variant: 'ghost', onClick: () => { PG.logDocAccess(doc, user, 'download'); PG.saveItem(doc); } }).__raw;
      return h`<div class="list-row doc-row">${ic(kind === 'image' ? 'image' : kind === 'video' ? 'video' : kind === 'pdf' ? 'file-text' : 'file', 18)}<div class="list-row-main"><b>${doc.name}</b><span class="small muted">${meta}</span></div><span class="pill pill-neutral" title="${PG.ACCESS_HINT[doc.accessLevel] || ''}">${doc.accessLevel || 'Private'}</span>${kind === 'file' ? raw(dl) : raw(open + dl)}</div>`;
    });
    return raw(h`<div class="list">${raw(items.join(''))}</div>`);
  };

  /* ---------- reporting (flags go to the admin moderation queue) ---------- */
  PG.flagModal = (targetType, targetId, label) => {
    const F = UI.form([
      { name: 'reason', label: 'Reason', type: 'select', required: true, options: ['Inaccurate or misleading information', 'Spam or promotion', 'Offensive content', 'Personal or private data', 'Duplicates another record', 'Something else'] },
      { name: 'detail', label: 'Details', type: 'textarea', required: true, requiredMsg: 'Explain what is wrong so the moderators can act.', minLength: 15, rows: 3, span: true, placeholder: 'What is wrong, and where on the page is it?' },
    ], { cols: 1 });
    let m;
    m = UI.modal({ title: `Report ${label}`, body: '', actions: UI.btn({ label: 'Cancel', variant: 'ghost', onClick: () => m.close() }).__raw + UI.btn({ label: 'Send report', icon: 'flag', onClick: () => F.submit() }).__raw });
    m.body.appendChild(F.el);
    F.onSubmit((vals) => {
      S.insert('reports', { __prefix: 'RPT', reporterId: A.user().id, targetType, targetId, reason: vals.reason, detail: vals.detail, status: 'Open', resolution: '', resolvedBy: null, resolvedAt: null });
      N.push(PG.moderators(), { title: 'Content reported', body: `${label}: ${vals.reason}`, type: 'warn', link: '/admin?tab=moderation', refType: 'report', refId: targetId });
      IRL.audit.log('report.create', `Reported ${targetType} ${targetId}: ${vals.reason}`, targetId);
      m.close(); IRL.toast.ok('Report sent to the moderation team');
    });
  };
  PG.flagBtn = (user, targetType, targetId, label) => (user ? UI.btn({ label: 'Report', icon: 'flag', variant: 'ghost', size: 'sm', onClick: () => PG.flagModal(targetType, targetId, label) }) : raw(''));

  /* ---------- generic stat grid ---------- */
  PG.statGrid = (stats) => raw(h`<div class="statgrid">${raw(stats.filter(Boolean).map((s) => h`<div class="stat stat-card">${s.icon ? ic(s.icon, 18) : ''}<div class="stat-v">${s.value}</div><div class="stat-l">${s.label}</div>${s.sub ? raw(h`<div class="small muted">${s.sub}</div>`) : ''}</div>`).join(''))}</div>`);

  /* ---------- decision modal for moderation flows ---------- */
  PG.decideModal = ({ title, intro = '', fields, submitLabel = 'Save decision', onSubmit, wide = false }) => PG.modalForm({ title, intro, fields, submitLabel, cols: 1, wide, onSubmit });
})();
